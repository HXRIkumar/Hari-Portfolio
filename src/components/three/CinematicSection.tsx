'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { useCanRender3D } from '@/hooks/useCanRender3D'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { ScenePoster } from './ScenePoster'
import { cinematic } from './cinematic/progress'
import { cn } from '@/lib/utils/cn'

// Three.js lives entirely behind this dynamic import — never in landing JS.
const SceneRoot = dynamic(() => import('./SceneRoot'), { ssr: false, loading: () => null })

// Inlined (NOT imported from macbookConfig — that module pulls in three).
const GLB_URL = '/models/macbook-opt.glb'

/**
 * The cinematic. When 3D is capable: a tall scroll-track with a sticky canvas;
 * ScrollTrigger maps the track's progress (0–1) into `cinematic.progress`, which
 * the Canvas reads each frame. Otherwise: the static poster (no Three.js).
 *
 * Warm-up (keeps the landing's first-load JS + Lighthouse 100 intact):
 *  - On idle (after load): prefetch the GLB *bytes* (fetch only, no parse).
 *  - On first scroll intent: import the Three.js chunk (parse) — never at load,
 *    so Lighthouse (which doesn't scroll) never sees it.
 *  - Mount the canvas on the first real scroll, so by the time the track is in
 *    view the model is warm and the sequence is smooth (no pop-in).
 */
export function CinematicSection() {
  const decision = useCanRender3D()
  const sectionRef = useRef<HTMLDivElement>(null)
  const [canvasMounted, setCanvasMounted] = useState(false)
  // A throw inside the canvas (GLB 404 / parse failure) collapses the tall track
  // to the poster instead of escaping to the route error page.
  const [sceneFailed, setSceneFailed] = useState(false)

  // Warm the GLB bytes once the page is idle (no Three.js parse → Lighthouse-safe).
  useEffect(() => {
    if (decision !== '3d' || sceneFailed) return
    const ric: (cb: () => void) => number =
      typeof window.requestIdleCallback === 'function'
        ? (cb) => window.requestIdleCallback(cb, { timeout: 2000 })
        : (cb) => window.setTimeout(cb, 1200)
    const id = ric(() => {
      // low priority so it never competes with the LCP/critical path
      fetch(GLB_URL, { priority: 'low' } as RequestInit).catch(() => {})
    })
    return () => {
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(id)
      else window.clearTimeout(id)
    }
  }, [decision, sceneFailed])

  useEffect(() => {
    if (decision !== '3d' || sceneFailed) return
    const el = sectionRef.current
    if (!el) return

    let cancelled = false
    let trigger: { kill: () => void } | undefined
    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      trigger = ScrollTrigger.create({
        trigger: el,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          cinematic.progress = self.progress
        },
      })
      ScrollTrigger.refresh()
    })()

    // Warm the Three.js chunk on the FIRST scroll intent (not at load).
    let warmed = false
    const warmChunk = () => {
      if (warmed) return
      warmed = true
      import('./SceneRoot').catch(() => {})
    }

    // Mount on the first real scroll (track sits right after a 1-vh hero, so this
    // never fires at scroll 0 → Three.js stays out of first paint). Free when far.
    const onScroll = () => {
      warmChunk()
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const approaching = rect.top < vh * 0.9 && rect.bottom > -vh * 0.5
      setCanvasMounted(approaching)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()

    return () => {
      cancelled = true
      trigger?.kill()
      window.removeEventListener('scroll', onScroll)
    }
  }, [decision, sceneFailed])

  // Poster path (phones / low-tier / reduced-motion / no-WebGL / pending): no tall track.
  if (decision !== '3d' || sceneFailed) {
    return (
      <section aria-label="Workspace preview" className="relative">
        <ScenePoster reason={decision === 'pending' ? 'loading' : 'fallback'} />
      </section>
    )
  }

  // 3D path: tall scroll-track + sticky canvas.
  return (
    <section
      ref={sectionRef}
      aria-label="MacBook workspace — scroll to boot"
      style={{ height: '320vh' }}
      className="relative"
    >
      <div
        className={cn(
          'pointer-events-none sticky top-0 h-screen w-full overflow-hidden',
          'transition-opacity duration-700 ease-[var(--ease-out-soft)]',
          canvasMounted ? 'opacity-100' : 'opacity-0',
        )}
      >
        {canvasMounted ? (
          <ErrorBoundary onError={() => setSceneFailed(true)} fallback={null}>
            <SceneRoot />
          </ErrorBoundary>
        ) : null}
      </div>
    </section>
  )
}
