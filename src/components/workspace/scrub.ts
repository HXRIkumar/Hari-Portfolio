/**
 * Shared browser scrub state — written by the page scroll loop, read by the
 * WorkspaceBrowser's rAF. Plain mutable object on purpose (never React state →
 * no per-frame re-renders), mirroring three's `cinematic` progress object.
 */
export const workspace = { scrub: 0 }
