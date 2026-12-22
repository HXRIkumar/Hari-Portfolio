/**
 * Inline arrow. The font subsets have no arrow glyphs, so arrows are drawn,
 * never typed. Inherits the text colour and scales with the font size.
 */
const PATHS = {
  right: 'M2 8h11M9 4l4 4-4 4',
  left: 'M14 8H3M7 4 3 8l4 4',
  'up-right': 'M4 12 12 4M5.5 4H12v6.5',
} as const

export function Arrow({ direction = 'right', className }: { direction?: keyof typeof PATHS; className?: string }) {
  return (
    <svg
      className={className ?? 'link-arrow'}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="butt"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[direction]} />
    </svg>
  )
}
