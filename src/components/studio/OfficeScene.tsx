'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF, useTexture } from '@react-three/drei'
import * as THREE from 'three'
import { Macbook, type MacbookHandle } from '@/components/three/macbook/Macbook'
import { deskStops, type DeskStop } from './desk-guide'

export type StudioPhase = 'office' | 'entering' | 'desktop'
export type CameraMode = 'automatic' | 'manual'

interface OfficeProps {
  phase: StudioPhase
  cameraMode: CameraMode
  motionPaused: boolean
  discovery: DeskStop | null
  markers: RefObject<HTMLDivElement | null>
  screen: RefObject<HTMLDivElement | null>
  onReady: () => void
  onEntered: () => void
  onError: () => void
  onEnter: () => void
}

// The reference furniture was recomposed and given new PBR finishes in Blender.
// Source history and notices are preserved in docs/STUDIO-SOURCES.md.
function AdaptedOffice() {
  const { scene } = useGLTF('/models/studio/hari-office-v6.glb')
  const room = useMemo(() => {
    const clone = scene.clone(true)
    clone.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        // Daylight is baked into this room; it needs no per-frame shadow pass.
        object.castShadow = false
        object.receiveShadow = false
      }
    })
    return clone
  }, [scene])
  return <primitive object={room} />
}

function GroundShadow() {
  // The Blender area lights are shared with the furniture bake. A transparent
  // shadow catcher keeps their broad penumbra and precise foot contacts intact.
  const shadow = useTexture('/models/studio/ground-shadow-v6.webp')
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.329, 0.5]}>
    <planeGeometry args={[18, 18]} />
    <meshBasicMaterial map={shadow} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}

const START = new THREE.Vector3(-17.2, 14.4, 23.6)
const LOOK = new THREE.Vector3(-0.6, -0.8, 0.2)
const ROOM_ORBIT = new THREE.Spherical().setFromVector3(START.clone().sub(LOOK))
const SCALE = 7.2
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2)
const clamp = (t: number) => Math.min(1, Math.max(0, t))

function Scene({
  phase,
  cameraMode,
  motionPaused,
  discovery,
  markers,
  screen,
  onReady,
  onEntered,
  onEnter,
}: Omit<OfficeProps, 'onError'>) {
  const mb = useRef<MacbookHandle>(null)
  const { camera, size, invalidate, gl } = useThree()
  const progress = useRef(0)
  const transition = useRef({ from: 0, to: 0, started: -1 })
  const entered = useRef(false)
  const pointer = useRef({ x: 0, y: 0 })
  const orbit = useRef({ yaw: 0, pitch: 0, dragYaw: 0, dragPitch: 0, dragging: false, dragged: false, x: 0, y: 0, time: 0, hover: 0, hoverTarget: 0, hoverFrom: 0, hoverStarted: 0 })
  const orbitTravel = useRef({ fromYaw: 0, fromPitch: 0, toYaw: 0, toPitch: 0, started: 0 })
  const visible = useRef(true)
  const focus = useRef({ from: new THREE.Vector3(), to: new THREE.Vector3(), current: new THREE.Vector3(), radius: 1, fromRadius: 1, toRadius: 1, started: 0 })
  const scratch = useMemo(
    () => ({
      center: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      up: new THREE.Vector3(),
      position: new THREE.Vector3(),
      target: LOOK.clone(),
      corner: new THREE.Vector3(),
      rotation: new THREE.Quaternion(),
      start: START.clone(),
      look: LOOK.clone(),
      entryPosition: START.clone(),
      entryTarget: LOOK.clone(),
      entryUp: new THREE.Vector3(0, 1, 0),
      spherical: new THREE.Spherical(),
    }),
    [],
  )
  const setHover = useCallback((target: 0 | 1) => {
    const state = orbit.current
    if (state.hoverTarget === target) return
    state.hoverFrom = state.hover
    state.hoverTarget = target
    state.hoverStarted = performance.now()
    invalidate()
  }, [invalidate])

  useEffect(() => {
    const state = focus.current
    const stop = deskStops.find((item) => item.id === discovery)
    state.from.copy(state.current)
    state.fromRadius = state.radius
    state.to.copy(stop ? new THREE.Vector3(...stop.position).sub(LOOK) : new THREE.Vector3())
    state.toRadius = stop?.radius ?? 1
    state.started = performance.now()
    if (discovery) setHover(0)
    invalidate()
  }, [discovery, invalidate, setHover])

  useEffect(() => {
    onReady()
    const move = (event: PointerEvent) => {
      const bounds = gl.domElement.getBoundingClientRect()
      pointer.current.x = (event.clientX - bounds.left) / bounds.width - 0.5
      pointer.current.y = (event.clientY - bounds.top) / bounds.height - 0.5
      const state = orbit.current
      if (state.dragging && cameraMode === 'manual') {
        const dx = event.clientX - state.x
        const dy = event.clientY - state.y
        if (Math.abs(dx) + Math.abs(dy) > 2) state.dragged = true
        state.dragYaw = THREE.MathUtils.clamp(state.dragYaw - dx * 0.004, -0.75, 0.75)
        state.dragPitch = THREE.MathUtils.clamp(state.dragPitch - dy * 0.003, -0.25, 0.2)
        state.x = event.clientX
        state.y = event.clientY
      }
      if (phase === 'office') invalidate()
    }
    const down = (event: PointerEvent) => {
      if (phase !== 'office' || event.button !== 0) return
      orbit.current.dragged = false
      if (cameraMode !== 'manual') return
      orbit.current.dragging = true
      orbit.current.x = event.clientX
      orbit.current.y = event.clientY
      gl.domElement.setPointerCapture(event.pointerId)
    }
    const up = () => { orbit.current.dragging = false }
    const key = (event: KeyboardEvent) => {
      if (phase !== 'office' || cameraMode !== 'manual') return
      const target = event.target
      if (target instanceof Element && !target.closest('.studio-camera-controls, .studio-room')) return
      const state = orbit.current
      const steps: Record<string, [number, number]> = {
        ArrowLeft: [-0.07, 0], ArrowRight: [0.07, 0], ArrowUp: [0, -0.04], ArrowDown: [0, 0.04],
      }
      const step = steps[event.key]
      if (!step && event.key !== 'Home') return
      event.preventDefault()
      state.dragYaw = step ? THREE.MathUtils.clamp(state.dragYaw + step[0], -0.75, 0.75) : 0
      state.dragPitch = step ? THREE.MathUtils.clamp(state.dragPitch + step[1], -0.25, 0.2) : 0
      invalidate()
    }
    const visibility = () => {
      visible.current = !document.hidden
      if (visible.current) invalidate()
    }
    window.addEventListener('pointermove', move, { passive: true })
    gl.domElement.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', visibility)
    invalidate()
    return () => {
      window.removeEventListener('pointermove', move)
      gl.domElement.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', visibility)
      document.body.style.cursor = ''
    }
  }, [onReady, phase, invalidate, gl, cameraMode, motionPaused])

  useEffect(() => {
    if (phase === 'office') entered.current = false
    else setHover(0)
    if (phase === 'entering') {
      // Start from the view the visitor actually sees, including hover/drag.
      // Recomputing the wide orbit here makes a hovered laptop pull away first.
      scratch.entryPosition.copy(camera.position)
      scratch.entryTarget.copy(scratch.target)
      scratch.entryUp.copy(camera.up)
    }
    transition.current = {
      from: progress.current,
      to: phase === 'office' ? 0 : 1,
      started: -1,
    }
    invalidate()
  }, [phase, invalidate, setHover, camera, scratch])

  useFrame((_, delta) => {
    const laptop = mb.current
    if (!laptop) return
    const travel = transition.current
    if (travel.started < 0) travel.started = performance.now()
    const duration = 2600 * Math.abs(travel.to - travel.from)
    const elapsed = duration ? clamp((performance.now() - travel.started) / duration) : 1
    progress.current = THREE.MathUtils.lerp(travel.from, travel.to, elapsed)
    // Time, not frame count, owns the transition. A slow frame must not turn a
    // 2.6-second entrance into a loader timeout on a busy or software GPU.
    if (elapsed < 1) {
      invalidate()
    }
    const p = progress.current
    const t = ease(p)
    laptop.setLid(0.6 + 0.4 * ease(clamp(p / 0.55)))
    laptop.setScreenPower(clamp((p - 0.3) / 0.35))
    laptop.root?.updateMatrixWorld(true)
    const anchor = laptop.screenAnchor
    anchor.updateWorldMatrix(true, false)
    anchor.getWorldPosition(scratch.center)
    anchor.getWorldQuaternion(scratch.rotation)
    scratch.normal.set(0, 0, 1).applyQuaternion(scratch.rotation).normalize()
    scratch.up.set(0, 1, 0).applyQuaternion(scratch.rotation).normalize()

    const perspective = camera as THREE.PerspectiveCamera
    const screenHeight = laptop.screenSize.height * SCALE
    const screenWidth = laptop.screenSize.width * SCALE
    const aspect = size.width / size.height
    const tan = Math.tan(THREE.MathUtils.degToRad(perspective.fov) / 2)
    const distance = Math.max(
      screenHeight / (2 * tan * 0.84),
      screenWidth / (2 * tan * aspect * 0.9),
    )
    scratch.position.copy(scratch.center).addScaledVector(scratch.normal, distance)
    const state = orbit.current
    const dt = Math.min(delta, 0.05)
    const ambient = phase === 'office' && !motionPaused && !discovery && visible.current
    if (ambient) state.time += dt
    const yaw = discovery ? 0 : cameraMode === 'automatic'
      ? Math.sin(state.time * 0.18) * 0.1
      : state.dragYaw + pointer.current.x * 0.2
    const pitch = discovery ? 0 : cameraMode === 'automatic'
      ? Math.sin(state.time * 0.12) * 0.018
      : state.dragPitch + pointer.current.y * 0.08
    // Advance the previous segment before retargeting. Continuous pointer/auto
    // input stays smooth, while a stopped pointer or Home reset finishes in
    // bounded wall time even when a software GPU delivers very few frames.
    // Clamped-delta damping here formerly kept a paused room drawing for 15s+.
    const orbitMove = orbitTravel.current
    const orbitNow = performance.now()
    const orbitProgress = clamp((orbitNow - orbitMove.started) / 650)
    const orbitT = 1 - (1 - orbitProgress) ** 3
    state.yaw = THREE.MathUtils.lerp(orbitMove.fromYaw, orbitMove.toYaw, orbitT)
    state.pitch = THREE.MathUtils.lerp(orbitMove.fromPitch, orbitMove.toPitch, orbitT)
    let orbitMoving = orbitProgress < 1
    if (yaw !== orbitMove.toYaw || pitch !== orbitMove.toPitch) {
      orbitMove.fromYaw = state.yaw
      orbitMove.fromPitch = state.pitch
      orbitMove.toYaw = yaw
      orbitMove.toPitch = pitch
      orbitMove.started = orbitNow
      orbitMoving = true
    }
    // A bounded elapsed-time tween also settles on software/slow GPUs. Damping
    // with a clamped frame delta made a paused hover keep rendering for 15s+.
    const hoverProgress = clamp((performance.now() - state.hoverStarted) / 1250)
    state.hover = THREE.MathUtils.lerp(state.hoverFrom, state.hoverTarget, 1 - (1 - hoverProgress) ** 3)
    const focusState = focus.current
    const focusProgress = clamp((performance.now() - focusState.started) / 1250)
    const focusT = 1 - (1 - focusProgress) ** 3
    focusState.current.lerpVectors(focusState.from, focusState.to, focusT)
    focusState.radius = THREE.MathUtils.lerp(focusState.fromRadius, focusState.toRadius, focusT)
    scratch.spherical.copy(ROOM_ORBIT)
    scratch.spherical.theta += state.yaw
    scratch.spherical.phi = THREE.MathUtils.clamp(scratch.spherical.phi + state.pitch, 0.6, 1.35)
    scratch.spherical.radius *= (1 - state.hover * 0.4) * focusState.radius
    scratch.look.copy(LOOK).lerp(scratch.center, state.hover * 0.45)
    scratch.look.add(focusState.current)
    scratch.start.setFromSpherical(scratch.spherical).add(scratch.look)
    if (phase !== 'office') {
      scratch.start.copy(scratch.entryPosition)
      scratch.look.copy(scratch.entryTarget)
    }
    // Camera motion belongs to this one R3F clock; the actual DOM screen locks
    // perfectly still at handoff. Pausing stops both idle orbit and steam.
    if (phase === 'office' && (ambient || orbitMoving || hoverProgress < 1 || focusProgress < 1)) invalidate()
    // A re-entry during the reverse trip must also begin at the captured pose,
    // not apply the already-advanced global progress to that pose a second time.
    const cameraT = phase === 'office' ? t : ease(elapsed)
    camera.position.lerpVectors(scratch.start, scratch.position, cameraT)
    scratch.target.lerpVectors(scratch.look, scratch.center, cameraT)
    if (phase === 'office') camera.up.set(0, 1, 0)
    else camera.up.copy(scratch.entryUp)
    camera.up.lerp(scratch.up, cameraT).normalize()
    camera.lookAt(scratch.target)
    camera.updateMatrixWorld()
    if (discovery && markers.current && phase === 'office') {
      for (const stop of deskStops) {
        const marker = markers.current.querySelector<HTMLElement>(`[data-stop="${stop.id}"]`)
        if (!marker) continue
        scratch.corner.set(stop.position[0], stop.position[1], stop.position[2]).project(camera)
        marker.style.setProperty('--marker-x', `${(scratch.corner.x + 1) * size.width / 2}px`)
        marker.style.setProperty('--marker-y', `${(1 - scratch.corner.y) * size.height / 2}px`)
      }
    }

    const display = screen.current
    if (display && p > 0.96) {
      let left = Infinity,
        top = Infinity,
        right = -Infinity,
        bottom = -Infinity
      for (const [x, y] of CORNERS) {
        scratch.corner.set(
          (x * laptop.screenSize.width) / 2,
          (y * laptop.screenSize.height) / 2,
          0.002,
        )
        anchor.localToWorld(scratch.corner).project(camera)
        const px = ((scratch.corner.x + 1) * size.width) / 2
        const py = ((1 - scratch.corner.y) * size.height) / 2
        left = Math.min(left, px)
        top = Math.min(top, py)
        right = Math.max(right, px)
        bottom = Math.max(bottom, py)
      }
      display.style.setProperty('--screen-x', `${left}px`)
      display.style.setProperty('--screen-y', `${top}px`)
      display.style.setProperty('--screen-w', `${right - left}px`)
      display.style.setProperty('--screen-h', `${bottom - top}px`)
      display.dataset.screenAspect = (laptop.screenSize.width / laptop.screenSize.height).toFixed(5)
      // Runtime calibration evidence: independent full-glass projection lets
      // tests catch a doubled inset against the scene actually in the browser.
      let glassLeft = Infinity, glassTop = Infinity, glassRight = -Infinity, glassBottom = -Infinity
      for (const [x, y] of CORNERS) {
        scratch.corner.set(x * laptop.glassSize.width / 2, y * laptop.glassSize.height / 2, 0.002)
        anchor.localToWorld(scratch.corner).project(camera)
        const px = (scratch.corner.x + 1) * size.width / 2
        const py = (1 - scratch.corner.y) * size.height / 2
        glassLeft = Math.min(glassLeft, px); glassRight = Math.max(glassRight, px)
        glassTop = Math.min(glassTop, py); glassBottom = Math.max(glassBottom, py)
      }
      display.dataset.glassX = glassLeft.toFixed(3)
      display.dataset.glassY = glassTop.toFixed(3)
      display.dataset.glassWidth = (glassRight - glassLeft).toFixed(3)
      display.dataset.glassHeight = (glassBottom - glassTop).toFixed(3)
    }
    if (phase === 'entering' && p === 1 && !entered.current) {
      entered.current = true
      onEntered()
    }
  })

  return (
    <>
      <color attach="background" args={['#f0f2f5']} />
      <AdaptedOffice />
      <CoffeeSteam active={phase === 'office' && !motionPaused} />
      <ambientLight intensity={0.28} />
      <directionalLight
        position={[-5, 8, 3]}
        intensity={2.0}
        color="#fff7ed"
      />
      <directionalLight position={[5, 4, 0]} intensity={0.45} color="#d6e3ff" />
      <Environment resolution={128} frames={1} environmentIntensity={0.7}>
        <color attach="background" args={['#b8c4d4']} />
        <Lightformer
          position={[0, 6, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[12, 10, 1]}
          intensity={2}
        />
        <Lightformer
          position={[-5, 3, 2]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[7, 7, 1]}
          intensity={1.5}
        />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.335, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshBasicMaterial color="#f0f2f5" toneMapped={false} />
      </mesh>
      <GroundShadow />
      <group
        scale={SCALE}
        position={[0, -0.43, 0.32]}
        onClick={(event) => {
          if (phase === 'office' && !orbit.current.dragged) {
            event.stopPropagation()
            onEnter()
          }
        }}
        onPointerOver={() => {
          if (phase === 'office' && !discovery) {
            document.body.style.cursor = 'pointer'
            setHover(1)
          }
        }}
        onPointerOut={() => {
          document.body.style.cursor = ''
          setHover(0)
        }}
      >
        <Macbook ref={mb} />
      </group>
    </>
  )
}

function CoffeeSteam({ active }: { active: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv;
      void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `uniform float uTime; varying vec2 vUv;
      void main(){
        float y=vUv.y; float x=vUv.x-.5;
        float bend=sin(y*7.-uTime*.6)*.075*y+sin(y*12.+uTime*.3)*.045*y;
        float width=.025+y*.065;
        float a=exp(-pow((x-bend)/width,2.));
        a+=.5*exp(-pow((x+bend*.6-.08*y)/(width*.7),2.));
        float fade=smoothstep(0.,.09,y)*(1.-smoothstep(.45,1.,y));
        float drift=.75+.25*sin(y*18.-uTime*1.3);
        gl_FragColor=vec4(vec3(.62,.65,.68),a*fade*drift*.18);
      }`,
  }), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ camera }, delta) => {
    if (active && !document.hidden) material.uniforms.uTime!.value += Math.min(delta, 0.05)
    mesh.current?.quaternion.copy(camera.quaternion)
  })
  return <mesh ref={mesh} position={[2.07, 0.6, 0.71]} material={material} renderOrder={2}>
    <planeGeometry args={[0.65, 1.15]} />
  </mesh>
}

export default function OfficeScene(props: OfficeProps) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: START.toArray(), fov: 31, near: 0.05, far: 150 }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor('#f0f2f5', 1)
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 0.9
        gl.domElement.addEventListener('webglcontextlost', props.onError)
      }}
      aria-hidden="true"
      role="presentation"
    >
      <Suspense fallback={null}>
        <Scene {...props} />
      </Suspense>
    </Canvas>
  )
}
