/**
 * Skip links — first focusable elements. "Skip the animation" is added in
 * Phase 3 when the WebGL cinematic exists; the spine has no animation to skip.
 */
export function SkipLinks() {
  return (
    <a
      href="#main"
      className="sr-only z-[100] rounded-[var(--radius-md)] bg-fg px-4 py-2 text-sm font-medium text-bg focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      Skip to content
    </a>
  )
}
