'use client'

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber'
import { PerformanceMonitor, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { BAKE_URL, CAMERA, MODEL_URL, PARALLAX, SLEDS_URL } from './sceneConfig'
import { cellsShader, cloudShader, glassShader, glowShader, haloShader, streamShader, toolShader } from './shaders'
import { poseAt, type FrameRect, type StoryState } from './story'

type Vec3 = [number, number, number]
interface PathData { length: number; points: Vec3[] }
interface SceneMeta {
  paths: Record<string, PathData[]>
  orbit: { center: Vec3; radius: number; tilt: number }
  streams: Record<string, number>
  gate: { position: Vec3 } | null
  sleds: { project_sleds: number[]; slide: number }
}

export interface AISceneProps {
  /** Render loop runs only while true (hero on screen, tab visible). */
  active: boolean
  /** Freeze time at this value and skip parallax/story (poster capture). */
  still?: number
  /** Scroll story state (camera stations, sleds); absent = static hero framing. */
  story?: RefObject<StoryState>
  onReady?: () => void
  onDegrade?: () => void
  /** Hero only: the system part under the pointer (or null), in client px. */
  onHover?: (hit: { id: string; x: number; y: number } | null) => void
  /** Hero only: a part was clicked. */
  onPick?: (id: string) => void
}

/** Hover regions (three.js coords) for the hero: the parts of the system. */
const REGIONS: [string, THREE.Box3][] = [
  ['rack', new THREE.Box3(new THREE.Vector3(-5.7, 0, -2.6), new THREE.Vector3(-3.1, 2.95, -0.3))],
  ['retrieval', new THREE.Box3(new THREE.Vector3(-2.2, 0, -3.4), new THREE.Vector3(-0.9, 2.75, -2.1))],
  ['model', new THREE.Box3(new THREE.Vector3(-0.35, 0.3, -1.85), new THREE.Vector3(1.85, 3.15, 0.35))],
  ['gate', new THREE.Box3(new THREE.Vector3(2.7, 2.45, -1.0), new THREE.Vector3(3.65, 3.4, -0.2))],
  ['production', new THREE.Box3(new THREE.Vector3(3.0, 0, -1.4), new THREE.Vector3(5.4, 1.25, 0.3))],
]

const TOKEN_COUNT = 14
const TOKEN_SPEED = 1.05 // metres per second along the request path
/** Vertical fov (degrees) of a 16:9 frame with the given horizontal fov (radians). */
const vFov = (h: number) => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(h / 2) / (16 / 9)))
const V_FOV = vFov(CAMERA.horizontalFov)

function parseMeta(root: THREE.Object3D): SceneMeta {
  const meta = root.getObjectByName('Scene_meta') ?? root.getObjectByName('Scene meta')
  const data = meta?.userData ?? {}
  const json = <T,>(value: unknown, fallback: T): T => (value ? (JSON.parse(String(value)) as T) : fallback)
  return {
    paths: json(data.paths, {}),
    orbit: json(data.orbit, { center: [0, 0, 0], radius: 1, tilt: 0 }),
    streams: json(data.streams, {}),
    gate: json(data.eval_gate, null),
    sleds: json(data.sleds, { project_sleds: [], slide: 0.78 }),
  }
}

const toCurve = (points: Vec3[]) =>
  new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal')

/** Deterministic PRNG so the poster and the live scene agree. */
function rng(seed: number) {
  let s = seed >>> 0
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)
}

interface Packet { kind: string; curve: THREE.CatmullRomCurve3; length: number; u: number; speed: number; scale: THREE.Vector3; spin: number }

function Scene({ active, still, story, onReady, onHover, onPick }: Omit<AISceneProps, 'onDegrade'>) {
  const gltf = useGLTF(MODEL_URL)
  // ImageBitmaps are decoded off the main thread; an <img> texture would decode
  // inside the first upload, a long main-thread stall on phones.
  const [bakeImage, sledImage] = useLoader(THREE.ImageBitmapLoader, [BAKE_URL, SLEDS_URL], decodeBitmaps)
  const { camera, gl, invalidate, scene, size } = useThree()
  const [warm, setWarm] = useState(false)
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 })
  const time = useRef(still ?? 0)
  const intro = useRef(0)
  const ready = useRef(false)

  const built = useMemo(() => {
    const bake = new THREE.Texture(bakeImage)
    const sledBake = new THREE.Texture(sledImage)
    for (const texture of [bake, sledBake]) {
      texture.flipY = false
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy())
      texture.needsUpdate = true
    }

    const root = gltf.scene.clone(true)
    const meta = parseMeta(gltf.scene)
    const uniforms = {
      uTime: { value: 0 },
      uGate: { value: 0 },
      uIntro: { value: 10 },
      uFocus: { value: 0 },
      uSled: { value: new Float32Array(8) },
    }
    const lengths = new Array<number>(8).fill(1)
    for (const [key, id] of Object.entries(meta.streams)) {
      const list = meta.paths[key]
      if (list?.length) lengths[id] = list.reduce((sum, p) => sum + p.length, 0) / list.length
    }

    const unlit = new THREE.MeshBasicMaterial({ map: bake, toneMapped: false })
    const sledUnlit = new THREE.MeshBasicMaterial({ map: sledBake, toneMapped: false })
    const shader = (src: { vertexShader: string; fragmentShader: string }, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
      new THREE.ShaderMaterial({ ...src, uniforms, toneMapped: false, ...extra })
    const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
    const materials = {
      glow: shader(glowShader, { defines: { SLED_OFFSET: '' } }),
      cells: shader(cellsShader),
      stream: shader(streamShader, { uniforms: { ...uniforms, uLength: { value: lengths } }, defines: { USE_UV_FLOW: '' } }),
      glass: shader(glassShader, { transparent: true, depthWrite: false }),
      tool: shader(toolShader),
      // Fresnel glow shells: same geometry, inflated, additive — bloom without a post pass.
      glowShell: shader(glowShader, {
        uniforms: { ...uniforms, uWidth: { value: 0.03 }, uShell: { value: 0.5 } },
        defines: { SHELL: '', SLED_OFFSET: '' }, ...additive,
      }),
      streamShell: shader(streamShader, {
        uniforms: { ...uniforms, uLength: { value: lengths }, uWidth: { value: 0.045 }, uShell: { value: 0.55 } },
        defines: { USE_UV_FLOW: '', SHELL: '' }, ...additive,
      }),
    }

    const tools: { object: THREE.Object3D; phase: number }[] = []
    const sleds: { object: THREE.Object3D; index: number; base: THREE.Vector3 }[] = []
    const shells: [THREE.Mesh, THREE.ShaderMaterial][] = []
    root.traverse((object) => {
      const role = object.userData.role as string | undefined
      if (role === 'tool') tools.push({ object, phase: Number(object.userData.orbit_phase ?? 0) })
      if (role === 'sled') sleds.push({ object, index: Number(object.userData.sled_index ?? 0), base: object.position.clone() })
      if (!(object instanceof THREE.Mesh)) return
      object.frustumCulled = false
      switch ((object.parent?.userData.role as string | undefined) ?? role) {
        case 'static': object.material = unlit; break
        case 'sled': object.material = sledUnlit; break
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
    let gateU = -1
    if (curve && meta.gate) {
      const g = new THREE.Vector3(...meta.gate.position)
      let best = Infinity
      const p = new THREE.Vector3()
      for (let i = 0; i <= 400; i++) {
        curve.getPointAt(i / 400, p)
        const d = p.distanceToSquared(g)
        if (d < best) { best = d; gateU = i / 400 }
      }
    }

    const tokens = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.075, 0.075),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.82, 0.92, 1.0), toneMapped: false }), TOKEN_COUNT)
    tokens.frustumCulled = false
    const haloGeometry = new THREE.BufferGeometry()
    haloGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TOKEN_COUNT * 3), 3))
    haloGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(TOKEN_COUNT).fill(1), 1))
    const halos = new THREE.Points(haloGeometry, new THREE.ShaderMaterial({
      ...haloShader, uniforms: { uScale: { value: 100 } }, toneMapped: false, ...additive,
    }))
    halos.frustumCulled = false
    halos.renderOrder = 3

    // Data packets: blue compute traffic, white retrieved chunks, mint production requests.
    const random = rng(7)
    const packets: Packet[] = []
    const colors: THREE.Color[] = []
    const addPackets = (key: string, count: number, color: THREE.Color, scale: Vec3, speed: number, spin = 0) => {
      for (const path of meta.paths[key] ?? []) {
        const c = toCurve(path.points)
        const length = c.getLength()
        for (let i = 0; i < count; i++) {
          packets.push({ kind: key, curve: c, length, u: (i / count + random() * 0.05) % 1, speed, scale: new THREE.Vector3(...scale), spin })
          colors.push(color)
        }
      }
    }
    addPackets('compute', 4, new THREE.Color(0.32, 0.6, 1.25), [0.05, 0.03, 0.05], 0.9)
    addPackets('retrieval', 5, new THREE.Color(0.95, 0.98, 1.05), [0.1, 0.012, 0.07], 0.55, 1)
    addPackets('traffic', 3, new THREE.Color(0.45, 1.1, 0.8), [0.035, 0.035, 0.035], 1.2)
    const packetMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ toneMapped: false }), Math.max(1, packets.length))
    colors.forEach((c, i) => packetMesh.setColorAt(i, c))
    packetMesh.frustumCulled = false

    // Embedding space above the retrieval store: clustered points, lit by a moving query.
    const CLOUD = 380
    const cloudPos = new Float32Array(CLOUD * 3)
    const cloudSeed = new Float32Array(CLOUD)
    const centers = Array.from({ length: 7 }, () => {
      const v = new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar(0.25 + random() * 0.33)
      return v
    })
    const gauss = () => (random() + random() + random() - 1.5) * 0.17
    for (let i = 0; i < CLOUD; i++) {
      const c = centers[i % centers.length]
      cloudPos.set([c.x + gauss(), c.y * 0.8 + gauss() * 0.8, c.z + gauss()], i * 3)
      cloudSeed[i] = random()
    }
    const cloudGeometry = new THREE.BufferGeometry()
    cloudGeometry.setAttribute('position', new THREE.BufferAttribute(cloudPos, 3))
    cloudGeometry.setAttribute('aSeed', new THREE.BufferAttribute(cloudSeed, 1))
    const cloudUniforms = { uTime: uniforms.uTime, uQuery: { value: new THREE.Vector3() }, uScale: { value: 300 } }
    const cloud = new THREE.Points(cloudGeometry, new THREE.ShaderMaterial({ ...cloudShader, uniforms: cloudUniforms, toneMapped: false, ...additive }))
    cloud.position.set(-1.55, 1.82, -2.75)
    cloud.frustumCulled = false
    cloud.renderOrder = 3

    // Tool-call beams: model -> tool, lit while the agent "calls" that tool.
    const beamGeometry = new THREE.BufferGeometry()
    beamGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tools.length * 6), 3))
    beamGeometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tools.length * 6), 3))
    const beams = new THREE.LineSegments(beamGeometry, new THREE.LineBasicMaterial({ vertexColors: true, toneMapped: false, ...additive }))
    beams.frustumCulled = false
    beams.renderOrder = 3

    return { root, meta, uniforms, tools, sleds, sledUnlit, curve, gateU, tokens, halos, packets, packetMesh, cloud, cloudUniforms, centers, beams, materials, unlit, bake, sledBake }
  }, [gltf, bakeImage, sledImage, gl])

  useEffect(() => () => {
    for (const object of [built.tokens, built.halos, built.packetMesh, built.cloud, built.beams]) {
      object.geometry.dispose()
      ;(object.material as THREE.Material).dispose()
    }
    Object.values(built.materials).forEach((m) => m.dispose())
    built.unlit.dispose()
    built.sledUnlit.dispose()
    built.bake.dispose()
    built.sledBake.dispose()
  }, [built])

  // 2. Warm the GPU before the first visible frame, one step per frame: each texture
  // upload, then the shader programs (in parallel where KHR_parallel_shader_compile
  // exists). Until then nothing is drawn, so no single frame does all of it at once.
  useEffect(() => {
    let alive = true
    const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    ;(async () => {
      for (const texture of [built.bake, built.sledBake]) {
        await nextFrame()
        if (!alive) return
        gl.initTexture(texture)
      }
      for (const object of [built.root, built.tokens, built.halos, built.packetMesh, built.cloud, built.beams]) {
        await nextFrame()
        if (!alive) return
        await gl.compileAsync(object, camera, scene)
      }
      if (!alive) return
      setWarm(true)
      invalidate()
    })()
    return () => { alive = false }
  }, [built, gl, camera, scene, invalidate])

  const hovered = useRef<string | null>(null)
  useEffect(() => {
    if (still !== undefined) return
    const raycaster = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const hit = new THREE.Vector3()
    const canvas = gl.domElement
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return // touch scrolling is not hovering
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
      // Hover reveals the part's name — only on the hero shot, never as permanent tags.
      const st = story?.current
      const onHero = !st?.story || st.progress < 0.03
      let id: string | null = null
      const rect = canvas.getBoundingClientRect()
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom
      const overCopy = event.target instanceof Element && !!event.target.closest('a, button, .story__copy > *, .beat')
      if (onHero && inside && !overCopy) {
        ndc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
        raycaster.setFromCamera(ndc, camera)
        let best = Infinity
        for (const [name, box] of REGIONS) {
          if (raycaster.ray.intersectBox(box, hit)) {
            const d = hit.distanceToSquared(raycaster.ray.origin)
            if (d < best) { best = d; id = name }
          }
        }
      }
      hovered.current = id
      document.documentElement.style.cursor = id ? 'pointer' : ''
      onHover?.(id ? { id, x: event.clientX, y: event.clientY } : null)
    }
    const click = (event: MouseEvent) => {
      if (!hovered.current) return
      if (event.target instanceof Element && event.target.closest('a, button, input, textarea')) return
      onPick?.(hovered.current)
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('click', click)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('click', click)
      document.documentElement.style.cursor = ''
    }
  }, [still, gl, camera, story, onHover, onPick])

  const rig = useMemo(() => ({
    pos: new THREE.Vector3(...CAMERA.position),
    target: new THREE.Vector3(...CAMERA.target),
    frame: { x: 0, y: 0, w: 1, h: 1 } as FrameRect,
    sleds: new Float32Array(5),
    fov: V_FOV,
    started: false,
    goalPos: new THREE.Vector3(),
    goalTarget: new THREE.Vector3(),
    offset: new THREE.Vector3(),
    sph: new THREE.Spherical(),
    v: new THREE.Vector3(),
    m: new THREE.Matrix4(),
    q: new THREE.Quaternion(),
    e: new THREE.Euler(),
    s: new THREE.Vector3(1, 1, 1),
  }), [])

  useEffect(() => { invalidate() }, [active, invalidate])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20) // never jump after a stalled frame
    if (still === undefined) {
      time.current += dt
      intro.current += dt
    }
    const t = time.current
    const u = built.uniforms
    u.uTime.value = t
    u.uIntro.value = still === undefined ? intro.current : 10

    // ---- Camera: story station (or hero), damped, plus a little pointer parallax ----
    const st = story?.current
    const storyOn = still === undefined && !!st?.story
    const W = size.width
    const H = size.height
    const pose = storyOn ? poseAt(st.progress, W, H) : null
    rig.goalPos.fromArray(pose ? pose.pos : CAMERA.position)
    rig.goalTarget.fromArray(pose ? pose.target : CAMERA.target)
    const goalFrame = pose ? pose.frame : { x: 0, y: 0, w: W, h: H }
    const goalFov = vFov(THREE.MathUtils.degToRad(pose ? pose.hfov : THREE.MathUtils.radToDeg(CAMERA.horizontalFov)))
    const k = rig.started ? 1 - Math.exp(-dt * 4.2) : 1
    rig.started = true
    rig.pos.lerp(rig.goalPos, k)
    rig.target.lerp(rig.goalTarget, k)
    rig.frame.x += (goalFrame.x - rig.frame.x) * k
    rig.frame.y += (goalFrame.y - rig.frame.y) * k
    rig.frame.w += (goalFrame.w - rig.frame.w) * k
    rig.frame.h += (goalFrame.h - rig.frame.h) * k
    rig.fov += (goalFov - rig.fov) * k

    const p = pointer.current
    const pk = 1 - Math.exp(-dt * 2.5)
    p.sx += (p.x - p.sx) * pk
    p.sy += (p.y - p.sy) * pk
    rig.offset.copy(rig.pos).sub(rig.target)
    rig.sph.setFromVector3(rig.offset)
    rig.sph.theta -= p.sx * PARALLAX.yaw
    rig.sph.phi = THREE.MathUtils.clamp(rig.sph.phi + p.sy * PARALLAX.pitch, 0.2, 1.45)
    // Opening moment: a slow push-in on the hero shot.
    const heroWeight = storyOn ? Math.max(0, 1 - st.progress / 0.06) : 1
    const push = still === undefined ? Math.min(1, intro.current / 3.2) : 1
    rig.sph.radius *= 1 - 0.04 * (1 - (1 - push) ** 3) * heroWeight
    camera.position.setFromSpherical(rig.sph).add(rig.target)
    camera.lookAt(rig.target)
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = rig.fov
      camera.aspect = 16 / 9
      camera.setViewOffset(rig.frame.w, rig.frame.h, -rig.frame.x, -rig.frame.y, W, H)
      camera.updateProjectionMatrix()
    }
    camera.updateMatrixWorld()

    // Points (token halos, embeddings) are sized in world units: px per metre at depth 1.
    const pxPerMetre = (rig.frame.h * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(rig.fov) / 2))
    ;(built.halos.material as THREE.ShaderMaterial).uniforms.uScale.value = 0.26 * pxPerMetre
    built.cloudUniforms.uScale.value = 0.04 * pxPerMetre

    // ---- Project sleds slide out of the rack; their LEDs follow (shader offset) ----
    const sk = 1 - Math.exp(-dt * 6)
    const slide = built.meta.sleds.slide
    const order = built.meta.sleds.project_sleds
    for (let i = 0; i < rig.sleds.length; i++) {
      const goal = storyOn ? st.sleds[i] ?? 0 : 0
      rig.sleds[i] += (goal - rig.sleds[i]) * sk
    }
    for (const sled of built.sleds) {
      const k5 = order.indexOf(sled.index)
      const out = k5 >= 0 ? rig.sleds[k5] * slide : 0
      sled.object.position.set(sled.base.x, sled.base.y, sled.base.z + out)
      u.uSled.value[sled.index] = out
    }
    u.uFocus.value += ((storyOn ? st.focusModel : 0) - u.uFocus.value) * sk

    // ---- Agent tools orbit the model; each is "called" in turn ----
    const { center, radius, tilt } = built.meta.orbit
    const beamPos = built.beams.geometry.getAttribute('position') as THREE.BufferAttribute
    const beamCol = built.beams.geometry.getAttribute('color') as THREE.BufferAttribute
    built.tools.forEach((tool, i) => {
      const a = tool.phase + t * 0.22
      const pos = tool.object.position
      pos.set(center[0] + radius * Math.cos(a), center[1] + radius * Math.sin(a) * Math.sin(tilt),
        center[2] - radius * Math.sin(a) * Math.cos(tilt))
      tool.object.rotation.set(t * 0.4 + tool.phase, t * 0.6, 0)
      const cycle = (t / 4.2 + i / built.tools.length) % 1
      const kb = cycle < 0.28 ? Math.sin((cycle / 0.28) * Math.PI) : 0
      beamPos.setXYZ(i * 2, center[0], pos.y, center[2])
      beamPos.setXYZ(i * 2 + 1, pos.x, pos.y, pos.z)
      beamCol.setXYZ(i * 2, 0.1 * kb, 0.25 * kb, 0.6 * kb)
      beamCol.setXYZ(i * 2 + 1, 0.45 * kb, 0.75 * kb, 1.0 * kb)
    })
    beamPos.needsUpdate = true
    beamCol.needsUpdate = true

    // ---- Tokens travel the request path; the eval gate flashes as each passes ----
    const curve = built.curve
    if (curve) {
      const length = curve.getLength()
      const positions = built.halos.geometry.getAttribute('position') as THREE.BufferAttribute
      const alphas = built.halos.geometry.getAttribute('aAlpha') as THREE.BufferAttribute
      let gatePulse = 0
      for (let i = 0; i < TOKEN_COUNT; i++) {
        const tu = ((t * TOKEN_SPEED) / length + i / TOKEN_COUNT) % 1
        if (built.gateU >= 0) gatePulse = Math.max(gatePulse, Math.exp(-((((tu - built.gateU) * length) / 0.35) ** 2)))
        curve.getPointAt(tu, rig.v)
        const fade = Math.min(1, tu * 14, (1 - tu) * 10)
        rig.s.setScalar(0.55 + 0.45 * fade)
        rig.m.compose(rig.v, rig.q.setFromEuler(rig.e.set(t + i, t * 0.7 + i, 0)), rig.s)
        built.tokens.setMatrixAt(i, rig.m)
        positions.setXYZ(i, rig.v.x, rig.v.y, rig.v.z)
        alphas.setX(i, 0.85 * fade)
      }
      u.uGate.value = gatePulse
      built.tokens.instanceMatrix.needsUpdate = true
      positions.needsUpdate = true
      alphas.needsUpdate = true
    }

    // ---- Packets: compute (blue), retrieved chunks (white), production traffic (mint) ----
    // While a project sled is out, the GPU pushes more data down the cables.
    const working = Math.max(...rig.sleds)
    built.packets.forEach((packet, i) => {
      const boost = packet.kind === 'compute' ? 1 + 2.4 * working : 1
      packet.u = (packet.u + (dt * packet.speed * boost) / packet.length) % 1
      const pu = still === undefined ? packet.u : (packet.u + (t * packet.speed) / packet.length) % 1
      packet.curve.getPointAt(pu, rig.v)
      const fade = Math.min(1, pu * 12, (1 - pu) * 12)
      rig.s.copy(packet.scale).multiplyScalar(fade * (packet.kind === 'compute' ? 1 + 0.5 * working : 1))
      rig.q.setFromEuler(rig.e.set(0, packet.spin * (t * 1.5 + i), 0))
      rig.m.compose(rig.v, rig.q, rig.s)
      built.packetMesh.setMatrixAt(i, rig.m)
    })
    built.packetMesh.instanceMatrix.needsUpdate = true

    // ---- Embedding cloud: slow spin; the query drifts between clusters ----
    built.cloud.rotation.y = t * 0.08
    const c0 = built.centers[Math.floor(t / 3.2) % built.centers.length]
    const c1 = built.centers[(Math.floor(t / 3.2) + 1) % built.centers.length]
    const qk = THREE.MathUtils.smootherstep((t / 3.2) % 1, 0.55, 1)
    built.cloudUniforms.uQuery.value.lerpVectors(c0, c1, qk)

    if (!ready.current && warm) {
      ready.current = true
      intro.current = 0
      // Two frames: let shaders compile and the first image reach the screen.
      requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))
    }
  })

  return <group visible={warm}>
    <primitive object={built.root} />
    <primitive object={built.tokens} />
    <primitive object={built.halos} />
    <primitive object={built.packetMesh} />
    <primitive object={built.cloud} />
    <primitive object={built.beams} />
  </group>
}

/**
 * On-device check (open the site with `?fps`): live fps, p95 frame time, DPR,
 * canvas size and GPU. Lets anyone verify smoothness on real hardware (e.g. a
 * MacBook Air) instead of trusting a number measured on a faster machine.
 */
function FpsMeter() {
  const { gl } = useThree()
  const times = useRef<number[]>([])
  const last = useRef(0)
  useEffect(() => {
    const el = document.createElement('div')
    el.setAttribute('aria-hidden', 'true')
    Object.assign(el.style, {
      position: 'fixed', left: '12px', bottom: '12px', zIndex: '100', padding: '8px 10px', borderRadius: '8px',
      background: 'rgba(6,10,20,0.85)', color: '#cfe0ff', font: '11px/1.5 ui-monospace, monospace', pointerEvents: 'none',
    })
    document.body.appendChild(el)
    const ctx = gl.getContext()
    const info = ctx.getExtension('WEBGL_debug_renderer_info')
    const gpu = info ? String(ctx.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'GPU hidden'
    const timer = window.setInterval(() => {
      const sample = times.current.slice(-120)
      if (!sample.length) return
      const avg = sample.reduce((a, b) => a + b, 0) / sample.length
      const p95 = [...sample].sort((a, b) => a - b)[Math.floor(sample.length * 0.95)]
      const c = gl.domElement
      el.textContent = `${(1000 / avg).toFixed(0)} fps · p95 ${p95.toFixed(1)} ms · DPR ${gl.getPixelRatio()} · ${c.width}×${c.height} · ${gpu}`
    }, 500)
    return () => { window.clearInterval(timer); el.remove() }
  }, [gl])
  useFrame(() => {
    const now = performance.now()
    if (last.current) times.current.push(now - last.current)
    if (times.current.length > 240) times.current.splice(0, 120)
    last.current = now
  })
  return null
}

export default function AIScene({ active, still, story, onReady, onDegrade, onHover, onPick }: AISceneProps) {
  const [showFps] = useState(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fps'))
  const [dpr, setDpr] = useState(() =>
    typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, still !== undefined ? 2 : 1.5))
  const declines = useRef(0)

  return <Canvas
    flat
    dpr={dpr}
    frameloop={still !== undefined ? 'demand' : active ? 'always' : 'never'}
    gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: still !== undefined }}
    // `aspect` marks the camera as manual: the projection (view offset) is ours.
    camera={{ position: [...CAMERA.position], near: 0.04, far: 70, fov: V_FOV, aspect: 16 / 9 }}
    onCreated={({ gl }) => {
      gl.setClearColor(0x000000, 0)
      // The status check after each link waits on the GPU; keep it for development only.
      gl.debug.checkShaderErrors = process.env.NODE_ENV !== 'production'
      // Phones drop GPU contexts under memory pressure; a dead canvas would be a blank stage.
      gl.domElement.addEventListener('webglcontextlost', () => onDegrade?.(), { once: true })
    }}
    aria-hidden
  >
    {still === undefined && <PerformanceMonitor
      bounds={() => [45, 58]}
      onDecline={() => {
        declines.current += 1
        if (declines.current === 1) setDpr((d) => Math.min(d, 1.25))
        else if (declines.current === 2) setDpr(1)
        else onDegrade?.()
      }}
    />}
    <Scene active={active} still={still} story={story} onReady={onReady} onHover={onHover} onPick={onPick} />
    {showFps && still === undefined && <FpsMeter />}
  </Canvas>
}

function decodeBitmaps(loader: THREE.ImageBitmapLoader) {
  // The bakes are authored for flipY = false; no orientation or alpha rework.
  loader.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none' })
}

useGLTF.preload(MODEL_URL)
useLoader.preload(THREE.ImageBitmapLoader, [BAKE_URL, SLEDS_URL], decodeBitmaps)
