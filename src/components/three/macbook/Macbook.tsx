'use client'

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import type { ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { useMacbookGLTF } from './MacbookModel'
import { LID_MESH_NAMES, CLOSE_ANGLE, SCREEN, SCREEN_GLASS_MESH } from './macbookConfig'

/** Centered rounded-rectangle shape in the XY plane (for the display panel). */
function roundedRect(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  const rr = Math.min(r, w / 2, h / 2)
  s.moveTo(x + rr, y)
  s.lineTo(x + w - rr, y)
  s.quadraticCurveTo(x + w, y, x + w, y + rr)
  s.lineTo(x + w, y + h - rr)
  s.quadraticCurveTo(x + w, y + h, x + w - rr, y + h)
  s.lineTo(x + rr, y + h)
  s.quadraticCurveTo(x, y + h, x, y + h - rr)
  s.lineTo(x, y + rr)
  s.quadraticCurveTo(x, y, x + rr, y)
  return s
}

export interface MacbookHandle {
  /** 0 = closed (flat), 1 = fully open. Driven by the scroll timeline. */
  setLid: (t: number) => void
  /** DEBUG: set the raw hinge angle (radians) directly. For calibration only. */
  setLidAngle: (rad: number) => void
  /** 0 = screen dark, 1 = full emissive/boot glow. */
  setScreenPower: (t: number) => void
  /** world-space anchor glued to the screen face (for the boot <Html>). */
  screenAnchor: THREE.Object3D
  /** planar size of the display in world units (before wrapper scale). */
  screenSize: { width: number; height: number }
  /** Full measured glass, before the small lit-panel safety inset. */
  glassSize: { width: number; height: number }
  root: THREE.Group | null
}

/** Lid folds forward (+) to close. Verified via dev/inspect: +CLOSE_ANGLE = clean
 *  shut clamshell (logo up); rotation 0 = baked-open pose. */
const LID_SIGN = 1

/**
 * The MacBook shell. Clones the loaded GLB, groups the 13 lid meshes onto a
 * hinge pivot (THREE.attach preserves world transforms), and exposes an
 * imperative API so the scroll timeline can drive it without React re-renders.
 * Hinge point + display geometry are derived from the dequantized geometry at
 * runtime (see macbookConfig for why we can't hardcode meters).
 */
export const Macbook = forwardRef<MacbookHandle, ThreeElements['group']>(
  function Macbook(props, ref) {
    const { scene } = useMacbookGLTF()
    const rootRef = useRef<THREE.Group>(null)

    const built = useMemo(() => {
      const model = scene.clone(true)
      model.updateMatrixWorld(true)

      // collect lid meshes by authored name set
      const lidMeshes: THREE.Object3D[] = []
      model.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && LID_MESH_NAMES.has(o.name)) lidMeshes.push(o)
      })

      // lid world bbox -> hinge (bottom-front edge: min Y, max Z)
      const lidBox = new THREE.Box3()
      lidMeshes.forEach((m) => lidBox.expandByObject(m))
      const hinge = new THREE.Vector3(0, lidBox.min.y, lidBox.max.z)

      // hinge pivot, child of model root (which carries only scale/translation,
      // so pivot.rotation.x == rotation about the world X hinge axis)
      const pivot = new THREE.Group()
      pivot.name = '__lidPivot'
      pivot.position.copy(hinge)
      model.add(pivot)
      model.updateMatrixWorld(true)
      lidMeshes.forEach((m) => pivot.attach(m)) // preserves world transform

      // Matte the mirror-like camera lens/glass so the notch doesn't catch a
      // specular hotspot (the "flashlight" blob). Clone the material first so we
      // don't mutate the shared GLTF cache.
      const matteNotch = new Set(['Object_87', 'Object_83'])
      const clonedMats: THREE.Material[] = []
      lidMeshes.forEach((o) => {
        const mesh = o as THREE.Mesh
        if (matteNotch.has(mesh.name) && mesh.material instanceof THREE.MeshStandardMaterial) {
          const mat = mesh.material.clone()
          mat.roughness = 0.85
          mat.metalness = 0.1
          mat.envMapIntensity = 0.2
          mesh.material = mat
          clonedMats.push(mat)
        }
      })

      // Measure the real display from the glossy glass mesh, so the screen panel
      // matches THIS model's rounded display rect (inside the bezel, correct aspect).
      const glassMesh = lidMeshes.find((m) => m.name === SCREEN_GLASS_MESH)
      const glassBox = new THREE.Box3()
      glassBox.setFromObject(glassMesh ?? lidMeshes[0]!)
      const gSize = new THREE.Vector3()
      glassBox.getSize(gSize)
      const glassCenter = new THREE.Vector3()
      glassBox.getCenter(glassCenter)

      const faceLen = Math.hypot(gSize.y, gSize.z) // screen height along the tilt
      const dispW = gSize.x * (1 - 2 * SCREEN.insetX)
      const dispH = faceLen * (1 - 2 * SCREEN.insetY)

      // screen anchor at the glass center, tilted to the open screen normal
      const screenAnchor = new THREE.Object3D()
      screenAnchor.name = '__screenAnchor'
      screenAnchor.position.copy(glassCenter)
      screenAnchor.rotation.x = -SCREEN.tilt
      model.add(screenAnchor)
      model.updateMatrixWorld(true)
      pivot.attach(screenAnchor) // now moves with the lid

      // rounded-rect emissive panel, inset to the lit display area
      const radius = Math.min(dispW, dispH) * SCREEN.radiusFrac
      const screenGeo = new THREE.ShapeGeometry(roundedRect(dispW, dispH, radius), 24)
      // Pure-black display (NO blue) — a real Mac powers on to a black backlit
      // screen; the Apple logo (DOM) sits on it, then the browser fills it.
      const screenMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color('#000000'),
        emissive: new THREE.Color('#0a0a0b'),
        emissiveIntensity: 0,
        roughness: 0.4,
        metalness: 0,
      })
      const screenPlane = new THREE.Mesh(screenGeo, screenMat)
      screenPlane.position.z = 0.002 // nudge toward viewer to avoid z-fighting
      screenAnchor.add(screenPlane)

      return {
        model,
        pivot,
        screenAnchor,
        screenMat,
        screenGeo,
        clonedMats,
        screenSize: { width: dispW, height: dispH },
        glassSize: { width: gSize.x, height: faceLen },
      }
    }, [scene])

    // closed at t=0 (rotated by CLOSE_ANGLE), open at t=1 (baked pose)
    useEffect(() => {
      built.pivot.rotation.x = LID_SIGN * CLOSE_ANGLE // start closed
    }, [built])

    useImperativeHandle(
      ref,
      (): MacbookHandle => ({
        setLid: (t) => {
          built.pivot.rotation.x = LID_SIGN * CLOSE_ANGLE * (1 - THREE.MathUtils.clamp(t, 0, 1))
        },
        setLidAngle: (rad) => {
          built.pivot.rotation.x = rad
        },
        setScreenPower: (t) => {
          built.screenMat.emissiveIntensity = THREE.MathUtils.clamp(t, 0, 1) * 1.6
        },
        screenAnchor: built.screenAnchor,
        screenSize: built.screenSize,
        glassSize: built.glassSize,
        root: rootRef.current,
      }),
      [built],
    )

    // dispose the assets we created
    useEffect(() => {
      const { screenGeo, screenMat, clonedMats } = built
      return () => {
        screenGeo.dispose()
        screenMat.dispose()
        clonedMats.forEach((m) => m.dispose())
      }
    }, [built])

    return (
      <group ref={rootRef} {...props}>
        <primitive object={built.model} />
      </group>
    )
  },
)
