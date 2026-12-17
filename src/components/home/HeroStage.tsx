'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useCanRender3D } from '@/hooks/useCanRender3D'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { POSTER, SCENE_LABELS } from './scene/sceneConfig'

// three.js, R3F and the GLB never enter the first-load bundle.
const AIScene = dynamic(() => import('./scene/AIScene'), { ssr: false })

const POSTER_ALT =
  'A dark 3D diorama of an AI system: GPU server racks feed a transformer model stack, helped by a retrieval store and orbiting agent tools; its output passes an evaluation gate before reaching production servers.'

/**
 * Poster first (it is the LCP image and the whole experience on phones,
 * reduced-motion and low-power devices). Capable desktops upgrade to the live
 * scene on the first sign of intent, or after the page has been idle a while.
 */
export function HeroStage() {
  const stage = useRef<HTMLDivElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const [intent, setIntent] = useState(false)
  const decision = useCanRender3D(true, intent)
  const [ready, setReady] = useState(false)
  const [settled, setSettled] = useState(false)
  const [failed, setFailed] = useState(false)
  const [visible, setVisible] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)

  useEffect(() => {
    let fired = false
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart'] as const
    const fire = () => {
      if (fired) return
      fired = true
      setIntent(true)
      events.forEach((e) => window.removeEventListener(e, fire))
    }
    events.forEach((e) => window.addEventListener(e, fire, { passive: true }))
    // Idle fallback: never compete with first paint or the first interaction.
    const timer = window.setTimeout(() => {
      if ('requestIdleCallback' in window) window.requestIdleCallback(fire, { timeout: 2000 })
      else fire()
    }, 4500)
    return () => {
      window.clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, fire))
    }
  }, [])

  useEffect(() => {
    const node = stage.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '80px' })
    observer.observe(node)
    const onVisibility = () => setPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const onReady = useCallback(() => {
    setReady(true)
    window.setTimeout(() => setSettled(true), 900)
  }, [])
  const onFail = useCallback(() => setFailed(true), [])

  const live = decision === '3d' && !failed

  return (
    <div ref={stage} className="hero-stage" data-state={live ? (ready ? 'live' : 'loading') : 'poster'}>
      <picture>
        <source media="(max-width: 767px)" srcSet={POSTER.small} type="image/webp" />
        <img
          src={POSTER.src}
          alt={POSTER_ALT}
          width={POSTER.width}
          height={POSTER.height}
          fetchPriority="high"
          decoding="async"
          className="hero-stage__poster"
          style={{ opacity: settled && live ? 0 : 1 }}
        />
      </picture>
      {live && (
        <div className="hero-stage__canvas" style={{ opacity: ready ? 1 : 0 }}>
          <ErrorBoundary fallback={null} onError={onFail}>
            <AIScene active={visible && pageVisible} labels={labels} onReady={onReady} onDegrade={onFail} />
          </ErrorBoundary>
        </div>
      )}
      {/* Decorative: the figcaption names the same parts for assistive tech. */}
      <div ref={labels} className="hero-stage__labels" aria-hidden>
        {SCENE_LABELS.map((label) => (
          <span key={label.id} className="scene-label" data-anchor={label.anchor.join(',')}
            style={{ left: `${label.poster[0]}%`, top: `${label.poster[1]}%` }}>
            {label.text}
          </span>
        ))}
      </div>
    </div>
  )
}
