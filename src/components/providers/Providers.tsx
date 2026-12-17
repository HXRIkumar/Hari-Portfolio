'use client'

import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { usePrefsStore } from '@/stores/usePrefsStore'

/** Global preference bridge. Heavy animation libraries are intentionally not
 * started from the root layout: the client-facing routes use native scrolling,
 * and the optional `/workspace` experience reads scroll position directly.
 */
export function Providers({ children }: { children: ReactNode }) {
  const setPrefersReducedMotion = usePrefsStore((s) => s.setPrefersReducedMotion)

  // Track the OS reduced-motion preference.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [setPrefersReducedMotion])

  return <>{children}</>
}
