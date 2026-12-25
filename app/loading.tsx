/**
 * Route-transition placeholder. Shown while a segment below the root layout is
 * still resolving — the header, footer and skip links stay mounted, so only the
 * content area swaps.
 *
 * Sized `min-h-dvh` to match `not-found.tsx` and `error.tsx` deliberately: all
 * three occupy the same box, so moving between them never jumps the layout.
 *
 * The HK mark draws itself (`.loader-mark` in globals.css); under
 * `prefers-reduced-motion: reduce` it is shown whole and still.
 */
export default function Loading() {
  return (
    <section aria-busy="true" className="grid min-h-dvh place-items-center px-6">
      <svg aria-hidden viewBox="0 0 36 32" width="44" height="40" className="loader-mark">
        <path
          d="M5 3v26M19 3v26M5 16h14M31 3 19 16l12 13"
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={3.4}
          strokeLinejoin="miter"
        />
      </svg>
      {/* The mark is decorative; this is what a screen reader announces. */}
      <span role="status" className="sr-only">
        Loading page
      </span>
    </section>
  )
}
