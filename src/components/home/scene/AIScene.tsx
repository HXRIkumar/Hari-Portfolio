'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { PerformanceMonitor, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { BAKE_URL, CAMERA, MODEL_URL, PARALLAX, STAGE_ASPECT } from './sceneConfig'
import { cellsShader, glassShader, glowShader, haloShader, streamShader, toolShader } from './shaders'

type Vec3 = [number, number, number]
interface PathData { length: number; points: Vec3[] }
interface SceneMeta {
  paths: Record<string, PathData[]>
  orbit: { center: Vec3; radius: number; tilt: number }
  streams: Record<string, number>
}

export interface AISceneProps {
  /** Render loop runs only while true (hero on screen, tab visible). */
  active: boolean
  /** Freeze time at this value and skip parallax (poster capture). */
  still?: number
  /** Container of DOM labels (`data-anchor="x,y,z"`) to keep pinned to the scene. */
  labels?: RefObject<HTMLDivElement | null>
  onReady?: () => void
  onDegrade?: () => void
}

const TOKEN_COUNT = 14
const TOKEN_SPEED = 1.05 // metres per second along the request path

function parseMeta(root: THREE.Object3D): SceneMeta {
  const meta = root.getObjectByName('Scene_meta') ?? root.getObjectByName('Scene meta')
  const data = meta?.userData ?? {}
  return {
    paths: JSON.parse(String(data.paths ?? '{}')) as SceneMeta['paths'],
    orbit: JSON.parse(String(data.orbit ?? '{"center":[0,0,0],"radius":1,"tilt":0}')) as SceneMeta['orbit'],
    streams: JSON.parse(String(data.streams ?? '{}')) as SceneMeta['streams'],
  }
}

function toCurve(points: Vec3[]) {
  return new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
}

function Scene({ active, still, labels, onReady }: Omit<AISceneProps, 'onDegrade'>) {
  const gltf = useGLTF(MODEL_URL)
  const bake = useLoader(THREE.TextureLoader, BAKE_URL)
  const { camera, gl, invalidate } = useThree()
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 })
  const time = useRef(still ?? 0)
  const ready = useRef(false)

  const built = useMemo(() => {
    bake.flipY = false
    bake.colorSpace = THREE.SRGBColorSpace
    bake.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
    bake.needsUpdate = true

    const root = gltf.scene.clone(true)
    const meta = parseMeta(gltf.scene)
    const uniforms = { uTime: { value: 0 }, uGate: { value: 0 } }
    const lengths = new Array<number>(8).fill(1)
    for (const [key, id] of Object.entries(meta.streams)) {
      const list = meta.paths[key]
      if (list?.length) lengths[id] = list.reduce((sum, p) => sum + p.length, 0) / list.length
    }

    const unlit = new THREE.MeshBasicMaterial({ map: bake, toneMapped: false })
    const shader = (src: { vertexShader: string; fragmentShader: string }, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
      new THREE.ShaderMaterial({ ...src, uniforms, toneMapped: false, ...extra })
    const materials = {
      glow: shader(glowShader),
      cells: shader(cellsShader),
      stream: shader(streamShader, {
        uniforms: { ...uniforms, uLength: { value: lengths } },
        defines: { USE_UV_FLOW: '' },
      }),
      glass: shader(glassShader, { transparent: true, depthWrite: false }),
      tool: shader(toolShader),
      // Fresnel glow shells: same geometry, inflated, additive — bloom without a post pass.
      glowShell: shader(glowShader, {
        uniforms: { ...uniforms, uWidth: { value: 0.03 }, uShell: { value: 0.5 } },
        defines: { SHELL: '' }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }),
      streamShell: shader(streamShader, {
        uniforms: { ...uniforms, uLength: { value: lengths }, uWidth: { value: 0.045 }, uShell: { value: 0.55 } },
        defines: { USE_UV_FLOW: '', SHELL: '' }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    }
    // The stream material got its own uniforms object; keep uTime shared.
    materials.stream.uniforms.uTime = uniforms.uTime

    const tools: { object: THREE.Object3D; phase: number }[] = []
    const shells: [THREE.Mesh, THREE.ShaderMaterial][] = []
    root.traverse((object) => {
      const role = object.userData.role as string | undefined
      if (role === 'tool') tools.push({ object, phase: Number(object.userData.orbit_phase ?? 0) })
      if (!(object instanceof THREE.Mesh)) return
      object.frustumCulled = role !== 'glass'
      const name = object.parent?.userData.role ? object.parent.userData.role : role
      switch (name ?? role) {
        case 'static': object.material = unlit; break
        case 'glow': object.material = materials.glow; shells.push([object, materials.glowShell]); break
        case 'cells': object.material = materials.cells; break
        case 'stream': object.material = materials.stream; shells.push([object, materials.streamShell]); break
        case 'glass': object.material = materials.glass; object.renderOrder = 2; break
        case 'tool': object.material = materials.tool; break
        default: break
      }
    })

    for (const [mesh, material] of shells) {
      const shell = new THREE.Mesh(mesh.geometry, material)
      shell.renderOrder = 4
      shell.frustumCulled = false
      mesh.add(shell) // inherits the (dequantizing) transform
    }

    // Quantized meshes carry their dequantization in the node transform: animate a
    // pivot placed at each tool's centre instead of overwriting that transform.
    root.updateMatrixWorld(true)
    for (const tool of tools) {
      const pivot = new THREE.Group()
      new THREE.Box3().setFromObject(tool.object).getCenter(pivot.position)
      root.add(pivot)
      pivot.updateMatrixWorld(true)
      pivot.attach(tool.object)
      tool.object = pivot
    }

    // One request = prompt -> up the model -> output -> eval gate -> production.
    const request = [...(meta.paths.prompt?.[0]?.points ?? []), ...(meta.paths.core?.[0]?.points ?? []),
      ...(meta.paths.output?.[0]?.points ?? [])]
    const curve = request.length > 3 ? toCurve(request) : null
    // Where along the request path the eval gate sits (closest sample).
    let gateU = -1
    const gate = (gltf.scene.getObjectByName('Scene_meta') ?? gltf.scene.getObjectByName('Scene meta'))?.userData.eval_gate
    if (curve && gate) {
      const g = new THREE.Vector3(...(JSON.parse(String(gate)) as { position: Vec3 }).position)
      let best = Infinity
      const p = new THREE.Vector3()
      for (let i = 0; i <= 400; i++) {
        curve.getPointAt(i / 400, p)
        const d = p.distanceToSquared(g)
        if (d < best) { best = d; gateU = i / 400 }
      }
    }

    const tokenGeometry = new THREE.BoxGeometry(0.075, 0.075, 0.075)
    const tokenMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.82, 0.92, 1.0), toneMapped: false })
    const tokens = new THREE.InstancedMesh(tokenGeometry, tokenMaterial, TOKEN_COUNT)
    tokens.frustumCulled = false
    const haloGeometry = new THREE.BufferGeometry()
    haloGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TOKEN_COUNT * 3), 3))
    haloGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(TOKEN_COUNT).fill(1), 1))
    const halos = new THREE.Points(haloGeometry, new THREE.ShaderMaterial({
      ...haloShader,
      uniforms: { uScale: { value: 520 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }))
    halos.frustumCulled = false
    halos.renderOrder = 3

    // Tool-call beams: model -> tool, lit while the agent "calls" that tool.
    const beamGeometry = new THREE.BufferGeometry()
    beamGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tools.length * 6), 3))
    beamGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tools.length * 6), 3))
    const beams = new THREE.LineSegments(beamGeometry, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    }))
    beams.frustumCulled = false
    beams.renderOrder = 3

    return { root, meta, uniforms, tools, curve, gateU, tokens, halos, beams, materials, unlit }
  }, [gltf, bake, gl])

  useEffect(() => () => {
    built.tokens.geometry.dispose()
    ;(built.tokens.material as THREE.Material).dispose()
    built.halos.geometry.dispose()
    ;(built.halos.material as THREE.Material).dispose()
    built.beams.geometry.dispose()
    ;(built.beams.material as THREE.Material).dispose()
    Object.values(built.materials).forEach((m) => m.dispose())
    built.unlit.dispose()
  }, [built])

  useEffect(() => {
    if (still !== undefined) return
    const move = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [still])

  const target = useMemo(() => new THREE.Vector3(...CAMERA.target), [])
  const base = useMemo(() => new THREE.Spherical().setFromVector3(new THREE.Vector3(...CAMERA.position).sub(target)), [target])
  const scratch = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3(1, 1, 1), sph: new THREE.Spherical() }), [])

  useEffect(() => { invalidate() }, [active, invalidate])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20) // never jump after a stalled frame
    if (still === undefined) time.current += dt
    const t = time.current
    built.uniforms.uTime.value = t

    // Camera: tiny damped parallax around the baked viewpoint.
    const p = pointer.current
    const k = 1 - Math.exp(-dt * 2.5)
    p.sx += (p.x - p.sx) * k
    p.sy += (p.y - p.sy) * k
    scratch.sph.copy(base)
    scratch.sph.theta -= p.sx * PARALLAX.yaw
    scratch.sph.phi += p.sy * PARALLAX.pitch
    camera.position.setFromSpherical(scratch.sph).add(target)
    camera.lookAt(target)
    camera.updateMatrixWorld()

    // Keep the DOM labels pinned to their 3D anchors as the camera drifts.
    const pins = labels?.current?.children
    if (pins) {
      for (let i = 0; i < pins.length; i++) {
        const pin = pins[i] as HTMLElement
        const [x, y, z] = (pin.dataset.anchor ?? '0,0,0').split(',').map(Number)
        scratch.v.set(x, y, z).project(camera)
        pin.style.left = `${((scratch.v.x + 1) * 50).toFixed(2)}%`
        pin.style.top = `${((1 - scratch.v.y) * 50).toFixed(2)}%`
      }
    }

    // Agent tools orbit the model (Blender circle tilted about X -> three coords).
    const { center, radius, tilt } = built.meta.orbit
    for (const tool of built.tools) {
      const a = tool.phase + t * 0.22
      tool.object.position.set(
        center[0] + radius * Math.cos(a),
        center[1] + radius * Math.sin(a) * Math.sin(tilt),
        center[2] - radius * Math.sin(a) * Math.cos(tilt),
      )
      tool.object.rotation.set(t * 0.4 + tool.phase, t * 0.6, 0)
    }

    // Each tool is called in turn: a beam from the model's core lights up for ~1 s.
    const beamPos = built.beams.geometry.getAttribute('position') as THREE.BufferAttribute
    const beamCol = built.beams.geometry.getAttribute('color') as THREE.BufferAttribute
    built.tools.forEach((tool, i) => {
      const cycle = (t / 4.2 + i / built.tools.length) % 1
      const k = cycle < 0.28 ? Math.sin((cycle / 0.28) * Math.PI) : 0
      const p = tool.object.position
      beamPos.setXYZ(i * 2, center[0], p.y, center[2])
      beamPos.setXYZ(i * 2 + 1, p.x, p.y, p.z)
      beamCol.setXYZ(i * 2, 0.1 * k, 0.25 * k, 0.6 * k)
      beamCol.setXYZ(i * 2 + 1, 0.45 * k, 0.75 * k, 1.0 * k)
    })
    beamPos.needsUpdate = true
    beamCol.needsUpdate = true

    // Tokens travel the request path; brighter inside the model.
    const curve = built.curve
    if (curve) {
      const length = curve.getLength()
      const positions = built.halos.geometry.getAttribute('position') as THREE.BufferAttribute
      const alphas = built.halos.geometry.getAttribute('aAlpha') as THREE.BufferAttribute
      let gatePulse = 0
      for (let i = 0; i < TOKEN_COUNT; i++) {
        const u = ((t * TOKEN_SPEED) / length + i / TOKEN_COUNT) % 1
        if (built.gateU >= 0) gatePulse = Math.max(gatePulse, Math.exp(-((((u - built.gateU) * length) / 0.35) ** 2)))
        curve.getPointAt(u, scratch.v)
        const fade = Math.min(1, u * 14, (1 - u) * 10)
        const size = 0.55 + 0.45 * fade
        scratch.s.setScalar(size)
        scratch.m.compose(scratch.v, scratch.q.setFromEuler(scratch.e.set(t + i, t * 0.7 + i, 0)), scratch.s)
        built.tokens.setMatrixAt(i, scratch.m)
        positions.setXYZ(i, scratch.v.x, scratch.v.y, scratch.v.z)
        alphas.setX(i, 0.85 * fade)
      }
      built.uniforms.uGate.value = gatePulse
      built.tokens.instanceMatrix.needsUpdate = true
      positions.needsUpdate = true
      alphas.needsUpdate = true
    }

    if (!ready.current) {
      ready.current = true
      // Two frames: let shaders compile and the first image reach the screen.
      requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))
    }
  })

  return <>
    <primitive object={built.root} />
    <primitive object={built.tokens} />
    <primitive object={built.halos} />
    <primitive object={built.beams} />
  </>
}

function FovRig() {
  const { camera, size } = useThree()
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return
    const aspect = size.width / size.height
    const h = CAMERA.horizontalFov
    // Keep the Blender framing: horizontal fit at the stage aspect.
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / Math.max(aspect, STAGE_ASPECT * 0.75)))
    camera.updateProjectionMatrix()
  }, [camera, size])
  return null
}

export default function AIScene({ active, still, labels, onReady, onDegrade }: AISceneProps) {
  const [dpr, setDpr] = useState(() =>
    typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, still !== undefined ? 2 : 1.75))
  const declines = useRef(0)

  return <Canvas
    flat
    dpr={dpr}
    frameloop={still !== undefined ? 'demand' : active ? 'always' : 'never'}
    gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still !== undefined }}
    camera={{ position: [...CAMERA.position], near: 0.5, far: 60, fov: 32 }}
    onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    aria-hidden
  >
    <FovRig />
    {still === undefined && <PerformanceMonitor
      bounds={() => [45, 58]}
      onDecline={() => {
        declines.current += 1
        if (declines.current === 1) setDpr((d) => Math.min(d, 1.25))
        else if (declines.current === 2) setDpr(1)
        else onDegrade?.()
      }}
    />}
    <Scene active={active} still={still} labels={labels} onReady={onReady} />
  </Canvas>
}

useGLTF.preload(MODEL_URL)
