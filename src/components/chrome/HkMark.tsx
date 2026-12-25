/** The HK mark. `draw` strokes it in once on load (`.hk-mark--draw` in globals.css). */
export function HkMark({ size = 22, draw = false }: { size?: number; draw?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 36 32"
      width={size}
      height={Math.round((size * 32) / 36)}
      className={draw ? 'hk-mark hk-mark--draw' : 'hk-mark'}
    >
      <path
        d="M5 3v26M19 3v26M5 16h14M31 3 19 16l12 13"
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={3.4}
        strokeLinejoin="miter"
      />
    </svg>
  )
}
