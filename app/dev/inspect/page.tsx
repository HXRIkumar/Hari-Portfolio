'use client'

/**
 * DEV-ONLY orientation inspector. Fixed 3/4 camera, laptop centered (no rise),
 * lid pinned to ?lid=<0..1> (0 = closed, 1 = open). Used to verify physical
 * orientation. noindex (robots disallows /dev/). Safe to delete.
 */
import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Macbook, type MacbookHandle } from '@/components/three/macbook/Macbook'
import { Lighting } from '@/components/three/Lighting'

function Rig({ lid, deg }: { lid: number; deg: number | null }) {
  const camera = useThree((s) => s.camera)
  const mb = useRef<MacbookHandle>(null)
  const target = useRef(new THREE.Vector3(0, 0.45, -0.2))
  useEffect(() => {
    camera.position.set(3.4, 2.6, 4.6)
  }, [camera])
  useFrame(() => {
    camera.lookAt(target.current)
    if (deg !== null) mb.current?.setLidAngle((deg * Math.PI) / 180)
    else mb.current?.setLid(lid)
    mb.current?.setScreenPower(1)
  })
  return (
    <group scale={6}>
      <Macbook ref={mb} />
    </group>
  )
}

export default function DevInspectPage() {
  const params = typeof window !== 'undefined' ? new URLSearchParams(location.search) : null
  const lid = Math.min(1, Math.max(0, parseFloat(params?.get('lid') ?? '0.5')))
  const degRaw = params?.get('deg')
  const deg = degRaw != null ? parseFloat(degRaw) : null
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b0b0c' }}>
      <Canvas
        camera={{ position: [3.4, 2.6, 4.6], fov: 35, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMappingExposure = 0.92
        }}
      >
        <Suspense fallback={null}>
          <Lighting />
          <Rig lid={lid} deg={deg} />
          <gridHelper args={[10, 10, '#444', '#222']} />
          <axesHelper args={[2]} />
        </Suspense>
      </Canvas>
      <div style={{ position: 'fixed', left: 12, top: 12, font: '12px monospace', color: '#888' }}>
        lid = {lid.toFixed(2)} · red=X green=Y(up) blue=Z · ground grid at Y=0
      </div>
    </div>
  )
}
