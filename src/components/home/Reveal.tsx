'use client'

import { useEffect } from 'react'

/**
 * Fades `[data-reveal]` blocks up once as they enter the screen. Only blocks still
 * below the fold are ever hidden, and only with motion allowed, so nothing is
 * hidden without JavaScript, under reduced motion, or at first paint.
 */
export function Reveal() {
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return
    const blocks = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight,
    )
    blocks.forEach((el) => (el.dataset.reveal = 'wait'))
    const io = new IntersectionObserver(
      (entries) => {
        let i = 0
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          el.style.transitionDelay = `${i++ * 60}ms`
          el.dataset.reveal = 'in'
          io.unobserve(el)
        }
      },
      { threshold: 0.2 },
    )
    blocks.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  return null
}
