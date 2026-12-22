'use client'

import { useEffect, useState } from 'react'
import { PALETTES, PALETTE_KEY } from '@/lib/palettes'

/** One button that steps through the palettes and remembers the choice. */
export function PaletteSwitcher() {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const current = PALETTES.findIndex((p) => p.id === document.documentElement.dataset.palette)
    if (current > 0) setIndex(current)
  }, [])

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PALETTES[index].themeColor)
  }, [index])

  const next = () => {
    const to = (index + 1) % PALETTES.length
    document.documentElement.dataset.palette = PALETTES[to].id
    try { localStorage.setItem(PALETTE_KEY, PALETTES[to].id) } catch { /* private mode: not remembered */ }
    setIndex(to)
  }

  return (
    <button type="button" onClick={next} className="palette-switch"
      aria-label={`Change colours. Now: ${PALETTES[index].name}`}>
      <span className="palette-switch__dots" aria-hidden>
        {PALETTES.map((p, i) => <i key={p.id} data-swatch={p.id} data-on={i === index ? '' : undefined} />)}
      </span>
      <span className="palette-switch__name" aria-hidden>{PALETTES[index].name}</span>
    </button>
  )
}
