'use client'

/**
 * DEV-ONLY: renders the hero scene frozen at a fixed time so the poster
 * (public/posters/ai-scene-*.webp) is captured from the exact runtime look.
 * `node scripts/blender/ai-scene/capture-poster.mjs` drives it. noindex via /dev/.
 */
import dynamic from 'next/dynamic'
import { useState } from 'react'

const AIScene = dynamic(() => import('@/components/home/scene/AIScene'), { ssr: false })

export default function PosterPage() {
  const [ready, setReady] = useState(false)
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center' }}>
      {/* Transparent page so the captured poster keeps its alpha channel. */}
      <style>{'html, body { background: transparent !important; }'}</style>
      <div id="poster-stage" data-ready={ready ? 'true' : 'false'} style={{ width: 1600, height: 900 }}>
        <AIScene active still={6.3} onReady={() => setReady(true)} />
      </div>
    </div>
  )
}
