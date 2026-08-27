'use client'

/**
 * DEV-ONLY poster renderer. Renders the CLOSED MacBook on the hero background at
 * a product 3/4 angle, full-bleed over the chrome, for capturing the hero still
 * (public/posters/*). noindex (robots disallows /dev/). Safe to delete.
 */
import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import { Macbook, type MacbookHandle } from '@/components/three/macbook/Macbook'
import { Lighting } from '@/components/three/Lighting'

function Rig() {
  const camera = useThree((s) => s.camera)
  const mb = useRef<MacbookHandle>(null)
  const target = useRef(new THREE.Vector3(0, 0.1, -0.05))
  useEffect(() => {
    camera.position.set(1.95, 1.05, 3.7)
  }, [camera])
  useFrame(() => {
    camera.lookAt(target.current)
    mb.current?.setLid(0) // closed
    mb.current?.setScreenPower(0)
  })
  return (
    <group scale={6}>
      <Macbook ref={mb} />
      <ContactShadows
        position={[0, -0.04, 0]}
        opacity={0.55}
        scale={1.6}
        blur={2.6}
        far={0.6}
        resolution={1024}
        color="#000000"
      />
    </group>
  )
}

export default function DevPosterPage() {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#0b0b0c' }}>
      <Canvas
        camera={{ position: [1.95, 1.05, 3.7], fov: 32, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true }}
        dpr={[1, 2]}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 0.92
        }}
      >
        <Suspense fallback={null}>
          <Lighting />
          <Rig />
        </Suspense>
      </Canvas>
    </div>
  )
}
