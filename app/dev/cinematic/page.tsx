'use client'

/**
 * DEV-ONLY calibration harness for the cinematic. Renders the canvas fullscreen
 * and pins cinematic.progress to ?p=<0..1>, bypassing scroll/Lenis so screenshots
 * are deterministic. Not linked anywhere; noindex. Safe to delete post-calibration.
 */
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { cinematic } from '@/components/three/cinematic/progress'

const SceneRoot = dynamic(() => import('@/components/three/SceneRoot'), { ssr: false })

export default function DevCinematicPage() {
  const [p, setP] = useState(1)

  useEffect(() => {
    const q = parseFloat(new URLSearchParams(window.location.search).get('p') ?? '1')
    const val = Number.isFinite(q) ? Math.min(1, Math.max(0, q)) : 1
    cinematic.progress = val
    setP(val)
    // keep pinned in case anything resets it
    const id = setInterval(() => {
      cinematic.progress = val
    }, 100)
    return () => clearInterval(id)
  }, [])

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0b0b0c' }}>
      <SceneRoot />
      <div
        style={{
          position: 'fixed',
          left: 12,
          top: 12,
          font: '12px monospace',
          color: '#888',
          zIndex: 50,
        }}
      >
        progress = {p.toFixed(2)}
      </div>
    </div>
  )
}
