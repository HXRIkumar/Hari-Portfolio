'use client'

import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { ExperienceScene } from './ExperienceScene'

/**
 * The WebGL canvas. Dynamically imported (ssr:false) by CinematicSection so
 * Three.js stays out of the landing's first-load JS. Fills its (sticky) parent.
 */
export default function SceneRoot() {
  return (
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
      camera={{ position: [2.05, 1.35, 4.1], fov: 35, near: 0.1, far: 100 }}
      style={{ width: '100%', height: '100%' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 0.92
      }}
    >
      <Suspense fallback={null}>
        <ExperienceScene />
      </Suspense>
    </Canvas>
  )
}
