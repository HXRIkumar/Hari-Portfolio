'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import styles from './Hero.module.css'

/** Weight steps sampled per letter to find how much wider it gets. */
const STEPS = 6

interface Line {
  row: HTMLElement
  /** Width at rest. */
  rest: number
  /** Width the pair estimates miss, measured after each frame and given back. */
  fix: number
}

interface Letter {
  el: HTMLElement
  line: Line
  rest: number
  max: number
  cur: number
  /** Width added at rest + 1 and at each sampled step, both kerning pairs broken. */
  extra: number[]
  /** Kerning given up on the pair with the next letter when the two weights differ. */
  kern: number
  want: number
  prev?: Letter
  next?: Letter
  margin: string
  cx: number
  cy: number
  r: number
}

/**
 * The page h1. On a mouse, letters near the pointer gain weight and give the extra
 * width back as negative margin, so the line never moves. Touch and reduced motion
 * keep the plain server-rendered text.
 */
export function HeroTitle({ name, role }: { name: string; role: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [split, setSplit] = useState(false)

  const lines = [
    { text: name, rest: 600, max: 800, className: styles.name },
    { text: role, rest: 400, max: 700, className: styles.role },
  ]

  useEffect(() => {
    const fine = matchMedia('(hover: hover) and (pointer: fine)')
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    if (!fine.matches || still.matches) return
    let live = true
    document.fonts.ready.then(() => {
      if (live) setSplit(true)
    })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    const h1 = ref.current
    if (!split || !h1) return
    const hero = h1.closest('section') ?? h1
    const still = matchMedia('(prefers-reduced-motion: reduce)')

    const rows = new Map<Element, Line>()
    const letters: Letter[] = Array.from(h1.querySelectorAll<HTMLElement>('[data-ch]')).map((el) => {
      const line = el.closest<HTMLElement>('[data-rest]')
      const rest = Number(line?.dataset.rest)
      const row = el.parentElement ?? el
      if (!rows.has(row)) rows.set(row, { row, rest: 0, fix: 0 })
      return {
        el,
        line: rows.get(row)!,
        rest,
        max: Number(line?.dataset.max),
        cur: rest,
        extra: [0],
        kern: 0,
        want: 0,
        margin: '',
        cx: 0,
        cy: 0,
        r: 1,
      }
    })
    for (const [i, l] of letters.entries()) {
      const n = letters[i + 1]
      if (n && l.el.nextSibling === n.el) {
        l.next = n
        n.prev = l
      }
    }

    let px = 0
    let py = 0
    let active = false
    let raf = 0
    let timer = 0

    // Width each letter adds to its line at each sampled weight. A letter on its own
    // weight loses kerning with both neighbours, so that loss is in every sample, and
    // the pair's share is measured apart to avoid counting it twice in frame().
    function measure() {
      for (const l of letters) {
        l.cur = l.rest
        l.margin = ''
        l.el.style.removeProperty('--w')
        l.el.style.marginInline = ''
      }
      const probe = document.createElement('span')
      probe.className = styles.ch
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre'
      h1!.append(probe)
      const width = () => probe.getBoundingClientRect().width
      for (const line of rows.values()) {
        line.rest = line.row.getBoundingClientRect().width
        line.fix = 0
      }
      for (const l of letters) {
        const base = l.line.rest
        l.extra = []
        for (let k = 0; k <= STEPS; k++) {
          const w = k ? l.rest + ((l.max - l.rest) * k) / STEPS : l.rest + 1
          l.el.style.setProperty('--w', String(w))
          l.extra.push(l.line.row.getBoundingClientRect().width - base)
        }
        l.el.style.removeProperty('--w')
        l.kern = 0
        if (l.next) {
          probe.style.setProperty('--w', String(l.rest))
          probe.textContent = `${l.el.textContent}${l.next.el.textContent}`
          probe.style.fontKerning = 'none'
          const plain = width()
          probe.style.fontKerning = ''
          l.kern = plain - width()
        }
      }
      probe.remove()
      const box = h1!.getBoundingClientRect()
      for (const l of letters) {
        const r = l.el.getBoundingClientRect()
        l.cx = r.left - box.left + r.width / 2
        l.cy = r.top - box.top + r.height / 2
        l.r = parseFloat(getComputedStyle(l.el).fontSize) * 1.15
      }
    }

    function extraAt(l: Letter, w: number) {
      const t = ((w - l.rest) / (l.max - l.rest)) * STEPS
      const i = Math.max(0, Math.min(STEPS - 1, Math.floor(t)))
      return l.extra[i] + (l.extra[i + 1] - l.extra[i]) * (t - i)
    }

    // A pair already counted by both letters gives back half its kerning to each, or
    // all of it when both sit at the same weight and kern again.
    function shared(l: Letter, n: Letter | undefined, kern: number) {
      if (!n || n.cur === n.rest) return 0
      return n.cur.toFixed(1) === l.cur.toFixed(1) ? kern : kern / 2
    }

    function frame() {
      raf = 0
      const box = h1!.getBoundingClientRect()
      const x = px - box.left
      const y = py - box.top
      let moving = false
      for (const l of letters) {
        let target = l.rest
        if (active) {
          const dx = (x - l.cx) / l.r
          const dy = (y - l.cy) / (l.r * 0.9)
          const d2 = dx * dx + dy * dy
          if (d2 < 1) target = l.rest + (l.max - l.rest) * (1 - d2) * (1 - d2)
        }
        let next = l.cur + (target - l.cur) * 0.16
        if (Math.abs(target - next) < 0.4) next = target
        else moving = true
        if (next !== l.cur) {
          l.cur = next
          if (next === l.rest) l.el.style.removeProperty('--w')
          else l.el.style.setProperty('--w', next.toFixed(1))
        }
      }
      const sum = new Map<Line, number>()
      for (const l of letters) {
        l.want =
          l.cur === l.rest
            ? 0
            : extraAt(l, l.cur) - shared(l, l.prev, l.prev?.kern ?? 0) - shared(l, l.next, l.kern)
        sum.set(l.line, (sum.get(l.line) ?? 0) + Math.abs(l.want))
      }
      for (const l of letters) {
        const total = sum.get(l.line) || 1
        const extra = l.want && l.want + (l.line.fix * Math.abs(l.want)) / total
        const margin = extra ? `${(-extra / 2).toFixed(2)}px` : ''
        if (margin !== l.margin) {
          l.margin = margin
          l.el.style.marginInline = margin
        }
      }
      // The browser reuses old shaping, so it keeps some kerning the estimates count as
      // lost and the other way round. Read each line back (layout is due before paint
      // anyway) and spread what is left over the letters that changed on the next frame.
      // A line back at rest with a stale kerning pair is reshaped once with kerning off
      // and on again, before anything paints.
      for (const line of rows.values()) {
        const off = line.row.getBoundingClientRect().width - line.rest
        if (sum.get(line)) {
          line.fix += off
          if (Math.abs(off) > 0.05) moving = true
        } else {
          line.fix = 0
          if (Math.abs(off) > 0.05) {
            line.row.style.fontKerning = 'none'
            line.row.getBoundingClientRect()
            line.row.style.fontKerning = ''
          }
        }
      }
      if (moving) raf = requestAnimationFrame(frame)
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(frame)
    }

    function onMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return
      if (still.matches) {
        if (active) {
          active = false
          kick()
        }
        return
      }
      px = e.clientX
      py = e.clientY
      active = true
      kick()
    }

    function onLeave() {
      active = false
      kick()
    }

    function onResize() {
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        active = false
        cancelAnimationFrame(raf)
        raf = 0
        measure()
      }, 150)
    }

    measure()
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerleave', onLeave)
    window.addEventListener('resize', onResize)
    return () => {
      hero.removeEventListener('pointermove', onMove)
      hero.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(raf)
      clearTimeout(timer)
    }
  }, [split])

  return (
    <h1 id="hero-title" ref={ref} className={styles.title}>
      {lines.map((line, i) => (
        <Fragment key={line.text}>
          {i > 0 ? ' ' : null}
          <span className={`${styles.line} ${line.className}`} data-rest={line.rest} data-max={line.max}>
            {split ? (
              <>
                <span className="visually-hidden">{line.text}</span>
                <span aria-hidden="true">
                  {Array.from(line.text).map((ch, j) =>
                    ch === ' ' ? (
                      ' '
                    ) : (
                      <span key={j} className={styles.ch} data-ch="">
                        {ch}
                      </span>
                    ),
                  )}
                </span>
              </>
            ) : (
              line.text
            )}
          </span>
        </Fragment>
      ))}
    </h1>
  )
}
