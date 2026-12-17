'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

const immersiveRoutes = new Set(['/workspace', '/os', '/contact', '/dev/ai-poster'])

/** Preserve server-rendered site chrome on document routes; the studio owns its chrome. */
export function RouteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  return immersiveRoutes.has(pathname) ? null : children
}
