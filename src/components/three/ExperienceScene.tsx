'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { Macbook, type MacbookHandle } from './macbook/Macbook'
import { Lighting } from './Lighting'
import { cinematic } from './cinematic/progress'
import { cinematicState, smooth, range as rng } from './cinematic/stages'
import { screenRect } from './cinematic/screenRect'
import { useSceneStore } from '@/stores/useSceneStore'
import { damp } from '@/lib/motion/tokens'

// Hero pose: a 3/4 of the closed laptop, off to the right.
const HERO_POS: [number, number, number] = [2.05, 1.35, 4.1]
const HERO_TARGET: [number, number, number] = [0.3, 0.55, -0.1]
const SETTLE_SCALE = 6.4
// Fraction of viewport height the SCREEN fills when settled. This is THE knob for
// the laptop's on-screen size — bigger = laptop commands more of the frame (the
// whole laptop still fits, with margin). ~0.47 makes it ~17% larger than 0.40.
const SCREEN_FILL = 0.47
// Vertical framing: raise the whole laptop slightly so it sits centred with the
// screen top comfortably below the fixed nav AND the keyboard/base fully in view.
// A parallel truck along the screen's up axis (camera + target shift together) so
// the screen stays perpendicular / axis-aligned. Positive = laptop sits higher.
const FRAME_RAISE = 0.24 // × screen height

interface Pose {
  pos: THREE.Vector3
  look: THREE.Vector3
  up: THREE.Vector3
}

export function ExperienceScene() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const macbookRef = useRef<MacbookHandle>(null)
  const wrapperRef = useRef<THREE.Group>(null)
  const settle = useRef<Pose | null>(null)
  const edgeLightRef = useRef<THREE.PointLight>(null)
  // Settle-lock: once the laptop is fully open/settled, freeze it — no further
  // transform/camera/projection writes — so it can NEVER drift on later scroll
  // or interaction. Unfreezes only if the user scrolls back up, or on resize.
  const settledRef = useRef(false)
  const lastW = useRef(0)
  const lastH = useRef(0)
  // pointer in normalized space (−1..1), tracked at the window (the canvas is
  // pointer-events:none, so R3F's own pointer never updates here).
  const pointer = useRef({ x: 0.15, y: 0.2 })
  const setQuality = useSceneStore((s) => s.setQuality)
  const quality = useSceneStore((s) => s.quality)

  const v = useMemo(
    () => ({
      heroPos: new THREE.Vector3(...HERO_POS),
      heroTarget: new THREE.Vector3(...HERO_TARGET),
      desiredPos: new THREE.Vector3(),
      desiredLook: new THREE.Vector3(),
      desiredUp: new THREE.Vector3(),
      worldUp: new THREE.Vector3(0, 1, 0),
      corner: new THREE.Vector3(),
    }),
    [],
  )

  // Compute the fixed settle pose ONCE: pose the laptop at its settled state
  // (centred, open, full scale), read the screen plane, and place the camera
  // perpendicular to it, pulled back so the whole laptop is framed with margin.
  useEffect(() => {
    const mb = macbookRef.current
    const wrap = wrapperRef.current
    if (!mb?.screenAnchor || !wrap) return
    const savePos = wrap.position.clone()
    const saveScale = wrap.scale.x
    wrap.position.set(0, 0, 0)
    wrap.scale.setScalar(SETTLE_SCALE)
    mb.setLid(1)
    wrap.updateMatrixWorld(true)
    mb.screenAnchor.updateWorldMatrix(true, false)

    const C = mb.screenAnchor.getWorldPosition(new THREE.Vector3())
    const Q = mb.screenAnchor.getWorldQuaternion(new THREE.Quaternion())
    const N = new THREE.Vector3(0, 0, 1).applyQuaternion(Q).normalize()
    const U = new THREE.Vector3(0, 1, 0).applyQuaternion(Q).normalize()
    const fovRad = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180
    const screenH = mb.screenSize.height * SETTLE_SCALE
    const dist = screenH / 2 / (Math.tan(fovRad / 2) * SCREEN_FILL)
    // parallel truck DOWN along the screen's up axis → raises the laptop in frame
    // (screen clears the nav, base stays in view; screen stays perpendicular).
    const raise = U.clone().multiplyScalar(screenH * FRAME_RAISE)

    settle.current = {
      pos: C.clone().addScaledVector(N, dist).sub(raise),
      look: C.clone().sub(raise),
      up: U.clone(),
    }

    // restore
    wrap.position.copy(savePos)
    wrap.scale.setScalar(saveScale)
    mb.setLid(0)
    wrap.updateMatrixWorld(true)
  }, [camera, v])

  // Track the cursor for the hero edge-light (a soft specular that sweeps the
  // dark closed lid so it feels alive). Window-level since the canvas is inert.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((_, dt) => {
    const p = cinematic.progress

    // Settle-LOCK: once fully open/settled, the laptop transform + camera are at
    // their FINAL values — stop rewriting them so the model can NEVER drift on
    // further scroll/interaction. Unfreezes only if the user scrolls back up
    // (p drops) or on resize. The screen-rect projection BELOW still runs every
    // frame (deterministic from the frozen camera; keeps the DOM overlay aligned).
    // Guard on settle.current so we never freeze before the settle pose exists.
    const settled = p >= 1 - 1e-4 && settle.current != null
    const frozen =
      settled && settledRef.current && size.width === lastW.current && size.height === lastH.current

    if (!frozen) {
      lastW.current = size.width
      lastH.current = size.height
      settledRef.current = settled

      const st = cinematicState(p)

      // hero edge-light: a soft cursor-tracked specular on the CLOSED lid, faded out
      // the moment the laptop starts to move/open. (Kept lightly damped — cosmetic.)
      const light = edgeLightRef.current
      if (light) {
        const lk = damp(0.12, dt)
        const heroFactor = 1 - smooth(rng(p, 0, 0.22))
        light.intensity = 6 * heroFactor
        const tx = 1.4 + pointer.current.x * 1.9
        const ty = 1.9 + pointer.current.y * 1.1
        light.position.x += (tx - light.position.x) * lk
        light.position.y += (ty - light.position.y) * lk
      }

      // Laptop transform — driven DIRECTLY from scroll (no per-frame damping) so it
      // tracks the scroll 1:1: zero lag, zero catch-up, a pure continuous function
      // of scroll. Smoothness comes from Lenis + the eased curves.
      if (wrapperRef.current) {
        wrapperRef.current.position.set(st.groupPos[0], st.groupPos[1], st.groupPos[2])
        wrapperRef.current.scale.setScalar(st.groupScale)
      }
      macbookRef.current?.setLid(st.lidT)
      macbookRef.current?.setScreenPower(st.powerT)

      // camera: blend hero pose → fixed settle pose (both in FRONT), also direct
      const sp = settle.current
      if (sp) {
        const t = smooth(rng(p, 0.06, 0.52))
        v.desiredPos.lerpVectors(v.heroPos, sp.pos, t)
        v.desiredLook.lerpVectors(v.heroTarget, sp.look, t)
        v.desiredUp.lerpVectors(v.worldUp, sp.up, t)
        camera.position.copy(v.desiredPos)
        camera.up.copy(v.desiredUp).normalize()
        camera.lookAt(v.desiredLook)
      }
    }

    // project the display rect to viewport px (axis-aligned at settle) → DOM fills it
    const anchor = macbookRef.current?.screenAnchor
    if (anchor) {
      anchor.updateWorldMatrix(true, false)
      const hw = macbookRef.current!.screenSize.width / 2
      const hh = macbookRef.current!.screenSize.height / 2
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      const signs = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const
      for (const [sx, sy] of signs) {
        v.corner.set(sx * hw, sy * hh, 0)
        anchor.localToWorld(v.corner)
        v.corner.project(camera)
        const px = (v.corner.x * 0.5 + 0.5) * size.width
        const py = (-v.corner.y * 0.5 + 0.5) * size.height
        minX = Math.min(minX, px)
        minY = Math.min(minY, py)
        maxX = Math.max(maxX, px)
        maxY = Math.max(maxY, py)
      }
      screenRect.x = minX
      screenRect.y = minY
      screenRect.w = maxX - minX
      screenRect.h = maxY - minY
      screenRect.ready = true
    }
  })

  return (
    <>
      <PerformanceMonitor onDecline={() => setQuality('low')} />
      <Lighting quality={quality} />
      {/* hero edge-light — soft, warm, cursor-tracked; only lit while closed */}
      <pointLight
        ref={edgeLightRef}
        position={[1.4, 1.9, 2.6]}
        intensity={0}
        distance={9}
        decay={2}
        color="#fff1df"
      />
      {/* initial transform matches cinematicState(0) so there is no mount-time jump */}
      <group ref={wrapperRef} scale={4.2} position={[1.45, 0.5, 0]}>
        <Macbook ref={macbookRef} />
      </group>
      <ContactShadows
        position={[0, -0.01, 0]}
        opacity={0.45}
        scale={14}
        blur={2.6}
        far={4}
        resolution={quality === 'high' ? 512 : 256}
        color="#000000"
      />
    </>
  )
}
