'use client'

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { usePrefsStore } from '@/stores/usePrefsStore'

/**
 * Global providers. Owns the SINGLE animation clock:
 * Lenis (smooth scroll) is driven by gsap.ticker, and ScrollTrigger updates on
 * Lenis scroll — one loop, no library brawl (see docs/architecture.md §5).
 *
 * Lenis + GSAP are imported DYNAMICALLY after mount so they stay out of the
 * initial JS bundle and never block LCP. Disabled entirely under reduced motion.
 */
export function Providers({ children }: { children: ReactNode }) {
  const setPrefersReducedMotion = usePrefsStore((s) => s.setPrefersReducedMotion)
  const prefersReducedMotion = usePrefsStore((s) => s.prefersReducedMotion)

  // Track the OS reduced-motion preference.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [setPrefersReducedMotion])

  // Smooth scroll + scroll-driven timeline clock. Re-runs if reduced-motion flips.
  useEffect(() => {
    if (prefersReducedMotion) return
    let cleanup: (() => void) | undefined
    let cancelled = false

    void (async () => {
      const [{ default: Lenis }, { gsap }, { ScrollTrigger }] = await Promise.all([
        import('lenis'),
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (cancelled) return

      gsap.registerPlugin(ScrollTrigger)
      const lenis = new Lenis({ lerp: 0.1, smoothWheel: true })
      // expose for tooling/tests (harmless)
      ;(window as unknown as Record<string, unknown>).__lenis = lenis

      lenis.on('scroll', ScrollTrigger.update)
      const onTick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(onTick)
      gsap.ticker.lagSmoothing(0)

      cleanup = () => {
        gsap.ticker.remove(onTick)
        lenis.destroy()
        ScrollTrigger.getAll().forEach((t) => t.kill())
      }
    })()

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [prefersReducedMotion])

  return <>{children}</>
}
