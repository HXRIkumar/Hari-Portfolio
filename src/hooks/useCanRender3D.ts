'use client'

import { useEffect, useState } from 'react'

export type Render3DDecision = 'pending' | '3d' | 'poster'

interface NavigatorWithExtras extends Navigator {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return !!canvas.getContext('webgl2')
  } catch {
    return false
  }
}

/**
 * Decides whether to ship the WebGL cinematic or the static poster.
 * Phones, low-tier devices, reduced-motion, no-WebGL2, and Save-Data all get the
 * poster — Three.js is never even loaded for them. See docs/performance-strategy.md §5.
 * SSR-safe: returns 'pending' until evaluated on the client.
 */
export function useCanRender3D(): Render3DDecision {
  const [decision, setDecision] = useState<Render3DDecision>('pending')

  useEffect(() => {
    const nav = navigator as NavigatorWithExtras
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const smallScreen = window.innerWidth < 768
    const fewCores =
      typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency < 4
    const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory < 4
    const saveData = nav.connection?.saveData === true

    const blocked =
      reduceMotion ||
      saveData ||
      (coarse && smallScreen) ||
      fewCores ||
      lowMemory ||
      !hasWebGL2()

    setDecision(blocked ? 'poster' : '3d')
  }, [])

  return decision
}
