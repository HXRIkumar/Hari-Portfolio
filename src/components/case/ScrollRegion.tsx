'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * A labelled box that scrolls sideways when its content is wider. It is a tab stop
 * (for keyboard scrolling) only while it actually scrolls; the server render assumes it does.
 */
export function ScrollRegion({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scrolls, setScrolls] = useState(true)

  useEffect(() => {
    const box = ref.current
    if (!box) return
    const check = () => setScrolls(box.scrollWidth > box.clientWidth)
    const observer = new ResizeObserver(check)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <div ref={ref} className={className} role="region" aria-label={label} tabIndex={scrolls ? 0 : undefined}>
      {children}
    </div>
  )
}
