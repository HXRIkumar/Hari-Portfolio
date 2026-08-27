import { create } from 'zustand'

interface PrefsState {
  /** mirrors prefers-reduced-motion; set by Providers via matchMedia */
  prefersReducedMotion: boolean
  setPrefersReducedMotion: (v: boolean) => void
}

/**
 * UI preferences. `prefersReducedMotion` is the single source of truth that
 * gates Lenis, GSAP ScrollTrigger, and Framer Motion reveals.
 */
export const usePrefsStore = create<PrefsState>((set) => ({
  prefersReducedMotion: false,
  setPrefersReducedMotion: (v) => set({ prefersReducedMotion: v }),
}))
