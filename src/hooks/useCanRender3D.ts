'use client'

import { useEffect, useRef, useState } from 'react'

export type Render3DDecision = 'pending' | '3d' | 'poster'

interface NavigatorWithExtras extends Navigator {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

/**
 * Browsers embedded in other apps (LinkedIn, Instagram, Facebook, X, Android WebViews).
 * They run with tight memory limits and drop WebGL contexts, so they get stills.
 */
const IN_APP_BROWSER = /LinkedInApp|FBAN|FBAV|Instagram|Twitter|Line\/|; wv\)/

function hasWebGL2(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2')
    if (!context) return false
    // This detached canvas only tests capability. Do not retain an unused GPU
    // context while the actual renderer creates its own. Cleanup is optional.
    try { context.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* best effort */ }
    return true
  } catch {
    return false
  }
}

/**
 * Decides whether to ship the WebGL cinematic or the static poster.
 * Phones, low-tier devices, reduced-motion, no-WebGL2, and Save-Data all get the
 * poster — Three.js is never even loaded for them. See docs/performance-strategy.md §5.
 * SSR-safe: returns 'pending' until evaluated on the client. Cheap device gates
 * always run; callers can defer the expensive GPU probe until explicit intent.
 * The default preserves the eager decision used by legacy cinematic callers.
 */
export function useCanRender3D(enabled = true, probeWebGL = true, allowPhones = false): Render3DDecision {
  const [decision, setDecision] = useState<Render3DDecision>('pending')
  const webGLSupported = useRef<boolean | null>(null)

  useEffect(() => {
    if (!enabled) {
      setDecision('poster')
      return
    }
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
      (!allowPhones && coarse && smallScreen) ||
      IN_APP_BROWSER.test(navigator.userAgent) ||
      fewCores ||
      lowMemory

    if (blocked) {
      setDecision('poster')
      return
    }
    if (!probeWebGL) {
      setDecision('pending')
      return
    }
    // Repeated intent or Strict Mode effects must not allocate more probes.
    if (webGLSupported.current === null) webGLSupported.current = hasWebGL2()
    setDecision(webGLSupported.current ? '3d' : 'poster')
  }, [enabled, probeWebGL, allowPhones])

  return decision
}
