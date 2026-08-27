'use client'

import { useEffect, useState } from 'react'
import { usePrefsStore } from '@/stores/usePrefsStore'

interface RoleSwitcherProps {
  roles: string[]
  intervalMs?: number
}

/**
 * Rotating role label with a subtle crossfade (NOT a typewriter).
 * A11y: the visual rotation is decorative (aria-hidden); screen readers get the
 * full, stable list. Under reduced motion the first role is shown statically.
 */
export function RoleSwitcher({ roles, intervalMs = 2800 }: RoleSwitcherProps) {
  const prefersReducedMotion = usePrefsStore((s) => s.prefersReducedMotion)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion || roles.length <= 1) return
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % roles.length)
    }, intervalMs)
    return () => clearInterval(id)
  }, [prefersReducedMotion, roles.length, intervalMs])

  return (
    <span className="inline-flex items-baseline">
      <span className="sr-only">{roles.join(', ')}</span>
      <span aria-hidden className="relative inline-grid">
        {roles.map((role, i) => (
          <span
            key={role}
            className="col-start-1 row-start-1 transition-[opacity,transform] duration-500 ease-[var(--ease-out-soft)] motion-reduce:transition-none"
            style={{
              opacity: i === index ? 1 : 0,
              transform: i === index ? 'translateY(0)' : 'translateY(0.35em)',
            }}
          >
            {role}
          </span>
        ))}
      </span>
    </span>
  )
}
