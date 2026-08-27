/**
 * Motion tokens — single source of truth (mirrors the CSS easing vars in
 * app/globals.css and docs/animation-plan.md §1). Used by Framer Motion / GSAP.
 */

/** Cubic-bezier easing curves as [x1,y1,x2,y2] tuples (Framer Motion format). */
export const ease = {
  cinematic: [0.83, 0, 0.17, 1],
  outExpo: [0.16, 1, 0.3, 1],
  standard: [0.4, 0, 0.2, 1],
  outSoft: [0.22, 1, 0.36, 1],
} as const

/** Durations in seconds (Framer Motion) — see design-system.md §6. */
export const duration = {
  micro: 0.12,
  short: 0.2,
  medium: 0.32,
  long: 0.56,
} as const

/** GSAP-flavoured easing names for ScrollTrigger timelines. */
export const gsapEase = {
  cinematic: 'power4.inOut',
  outExpo: 'expo.out',
  standard: 'power2.inOut',
  outSoft: 'power3.out',
} as const

/**
 * Frame-rate-independent lerp factor. Given a per-60fps-frame smoothing `k`
 * and a frame delta `dt` (seconds), returns the adjusted interpolation amount.
 */
export function damp(k: number, dt: number): number {
  return 1 - Math.pow(1 - k, dt * 60)
}
