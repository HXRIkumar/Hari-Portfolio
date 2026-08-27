import type { Metadata } from 'next'
import type { ReactNode } from 'react'

/**
 * Dev-only calibration harnesses (/dev/*). These are `'use client'` pages, so
 * they can't export metadata themselves — this server layout applies a route-
 * level `noindex` so they never land in search results even if a URL leaks
 * (robots.ts also disallows /dev/). Safe to delete along with the harnesses.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default function DevLayout({ children }: { children: ReactNode }) {
  return <>{children}</>
}
