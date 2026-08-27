'use client'

import { createElement, useEffect, useState } from 'react'
import type { ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils/cn'
import { usePrefsStore } from '@/stores/usePrefsStore'

interface RevealProps {
  children: ReactNode
  className?: string
  /** stagger delay in ms */
  delay?: number
  as?: ElementType
}

/**
 * Lightweight scroll-reveal via IntersectionObserver + CSS transition.
 * Dependency-free (no Framer Motion in the spine bundle). Respects reduced
 * motion: content is shown immediately with no transform. Polymorphic via
 * createElement to avoid the R3F JSX augmentation collapsing children to `never`.
 */
export function Reveal({ children, className, delay = 0, as = 'div' }: RevealProps) {
  const prefersReducedMotion = usePrefsStore((s) => s.prefersReducedMotion)
  const [el, setEl] = useState<HTMLElement | null>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisible(true)
      return
    }
    if (!el) return
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [el, prefersReducedMotion])

  return createElement(
    as,
    {
      ref: setEl,
      'data-revealed': visible,
      style: { transitionDelay: visible ? `${delay}ms` : '0ms' },
      className: cn(
        'transition-[opacity,transform] duration-700 ease-[var(--ease-out-soft)] motion-reduce:transition-none',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        className,
      ),
    },
    children,
  )
}
