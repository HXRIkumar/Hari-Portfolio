'use client'

import { createPortal } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import type { MediaAsset } from '@/types/content'

/**
 * Full-window image viewer (lightbox). Portaled to <body> so it escapes the
 * small in-MacBook browser rect (and any transformed/positioned ancestor) and
 * covers the whole viewport — the only way the tiny in-screen gallery tiles
 * become legible.
 *
 * - Keyboard: Esc closes, ←/→ navigate; focus is trapped while open and the
 *   caller returns focus to the trigger on close.
 * - Mouse: clicking the backdrop (a real <button> behind the image) closes.
 * - Scroll: body scroll is locked and `data-lenis-prevent` stops the smooth-
 *   scroll loop, so the page/laptop behind never moves while viewing.
 * - Reduced motion: the fade/scale is disabled via `motion-reduce`.
 */
export function ImageLightbox({
  images,
  index,
  onClose,
  onIndexChange,
}: {
  images: MediaAsset[]
  index: number
  onClose: () => void
  onIndexChange: (next: number) => void
}) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)
  const count = images.length
  const shot = images[index]

  const go = useCallback(
    (delta: number) => onIndexChange((index + delta + count) % count),
    [index, count, onIndexChange],
  )

  // fade/scale in on mount
  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(r)
  }, [])

  // lock body scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // move focus into the dialog on open
  useEffect(() => {
    dialogRef.current?.focus()
  }, [])

  // keyboard: Esc + arrows + Tab focus trap
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'ArrowRight' && count > 1) {
        e.preventDefault()
        go(1)
      } else if (e.key === 'ArrowLeft' && count > 1) {
        e.preventDefault()
        go(-1)
      } else if (e.key === 'Tab') {
        const root = dialogRef.current
        if (!root) return
        const f = root.querySelectorAll<HTMLElement>(
          'button:not([disabled]):not([tabindex="-1"])',
        )
        if (f.length === 0) return
        const first = f[0]
        const last = f[f.length - 1]
        const active = document.activeElement
        if (e.shiftKey && (active === first || active === root)) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && active === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [go, onClose, count])

  if (!shot) return null

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${shot.alt} — image ${index + 1} of ${count}`}
      tabIndex={-1}
      data-lenis-prevent
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/85 p-4 outline-none backdrop-blur-sm transition-opacity duration-200 motion-reduce:transition-none sm:p-8 ${
        shown ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Backdrop — click empty space to close. Mouse-only by design, and therefore
          hidden from assistive tech: it duplicated the X button's accessible name, so a
          screen reader announced "Close image viewer" twice for one visible control.
          Esc and the X button are the keyboard/AT paths. `aria-hidden` is safe here
          only because `tabIndex={-1}` keeps it out of the tab order. */}
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        data-lightbox-backdrop
        onClick={onClose}
        className="absolute inset-0 z-0 cursor-default"
      />

      <button
        type="button"
        onClick={onClose}
        aria-label="Close image viewer"
        className="absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full border border-white/20 bg-black/40 text-white/80 transition-colors hover:bg-black/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <X size={18} aria-hidden />
      </button>

      <figure className="relative z-10 flex max-h-full max-w-full flex-col items-center gap-3">
        {/* alt="" — the dialog aria-label and the figcaption below both name it */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={shot.src}
          alt=""
          width={shot.width}
          height={shot.height}
          className={`max-h-[78vh] w-auto max-w-full rounded-lg border border-white/10 object-contain shadow-2xl transition-transform duration-200 motion-reduce:transition-none ${
            shown ? 'scale-100' : 'scale-95'
          }`}
        />
        <figcaption className="max-w-2xl text-balance text-center text-sm text-white/70">
          {shot.alt}
          {count > 1 && (
            <span className="ml-2 font-mono text-xs text-white/60">
              {index + 1} / {count}
            </span>
          )}
        </figcaption>
      </figure>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Previous image"
            className="absolute left-2 top-1/2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white/80 transition-colors hover:bg-black/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:left-4"
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Next image"
            className="absolute right-2 top-1/2 z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white/80 transition-colors hover:bg-black/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4"
          >
            <ChevronRight size={20} aria-hidden />
          </button>
        </>
      )}
    </div>,
    document.body,
  )
}
