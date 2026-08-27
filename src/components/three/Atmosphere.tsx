/**
 * "Dark studio" atmosphere behind the laptop — Apple-product-photography-in-a-dark-
 * room. Depth you FEEL, not effects you SEE. Pure static gradients (no glowing
 * blobs, particles, aurora, or color washes). Sits BEHIND the canvas so the screen
 * stays clean. Pointer-inert.
 *
 * ── Atmosphere strength knobs (nudge these for #5) ───────────────────────────
 * KEY    = soft environmental light (studio softbox behind the laptop)
 * FLOOR  = grounds the laptop on a surface so it isn't floating in space
 * VIGNETTE = frames the composition, darkens toward the edges
 * Raise the alphas / lightness a touch for more presence; keep it short of "effect".
 */
const KEY =
  'radial-gradient(72% 58% at 50% 40%, oklch(0.27 0.028 256 / 0.8) 0%, oklch(0.20 0.016 256 / 0.34) 44%, transparent 78%)'
const FLOOR = 'linear-gradient(to bottom, transparent 58%, oklch(0.11 0.008 256 / 0.55) 100%)'
const VIGNETTE =
  'radial-gradient(135% 130% at 50% 42%, transparent 48%, oklch(0.06 0.004 60 / 0.72) 100%)'
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")"

export function Atmosphere() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ backgroundImage: KEY }} />
      <div className="absolute inset-0" style={{ backgroundImage: FLOOR }} />
      <div className="absolute inset-0" style={{ backgroundImage: VIGNETTE }} />
      <div
        className="absolute inset-0 opacity-[0.05] mix-blend-soft-light"
        style={{ backgroundImage: GRAIN, backgroundSize: '140px 140px' }}
      />
    </div>
  )
}
