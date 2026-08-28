/**
 * Route-transition placeholder. Shown while a segment below the root layout is
 * still resolving — the header, footer and skip links stay mounted, so only the
 * content area swaps.
 *
 * Sized `min-h-dvh` to match `not-found.tsx` and `error.tsx` deliberately: all
 * three occupy the same box, so moving between them never jumps the layout.
 *
 * Every route here is statically generated, so on a fast connection this is a
 * frame or two at most. It exists for the slow case — and so a transition never
 * flashes an empty column.
 *
 * Motion lives in `.loading-track` (globals.css), which freezes the sweep under
 * `prefers-reduced-motion: reduce` rather than removing the bar.
 */
export default function Loading() {
  return (
    <section aria-busy="true" className="grid min-h-dvh place-items-center px-6">
      <div className="w-full max-w-xs text-center">
        <p className="label-mono mb-5">Loading</p>
        <div aria-hidden className="loading-track" />
        <p className="mt-5 font-mono text-xs text-fg-subtle">Opening workspace_</p>
        {/* The visible copy above is decorative; this is what a screen reader announces. */}
        <span role="status" className="sr-only">
          Loading page
        </span>
      </div>
    </section>
  )
}
