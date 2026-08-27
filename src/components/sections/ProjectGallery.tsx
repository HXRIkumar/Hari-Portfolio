'use client'

import { useRef, useState } from 'react'
import { Maximize2 } from 'lucide-react'
import type { MediaAsset } from '@/types/content'
import { cn } from '@/lib/utils/cn'
import { ImageLightbox } from './ImageLightbox'

/**
 * Gallery grid of product screenshots. Each REAL shot is a button that opens a
 * full-window lightbox (ImageLightbox); placeholder shots render a static
 * gradient tile (not clickable). Used by the standalone case study
 * (`variant="page"`) and the in-MacBook CaseStudyPanel (`variant="compact"`).
 *
 * The lightbox navigates only real images, so a mixed real/placeholder gallery
 * never lands the viewer on a missing asset.
 */
export function ProjectGallery({
  images,
  variant = 'page',
}: {
  images: MediaAsset[]
  variant?: 'page' | 'compact'
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)

  const compact = variant === 'compact'
  const real = images.filter((s) => !s.placeholder)
  const tileRound = compact ? 'rounded-md' : 'rounded-[var(--radius-lg)]'

  function close() {
    setOpenIndex(null)
    triggerRef.current?.focus()
  }

  return (
    <>
      <ul className={cn('grid sm:grid-cols-2', compact ? 'gap-2' : 'gap-6')}>
        {images.map((shot) => (
          <li key={shot.src}>
            {shot.placeholder ? (
              <div
                className={cn(
                  'relative grid aspect-[16/10] place-items-center overflow-hidden border border-border bg-[radial-gradient(120%_120%_at_30%_20%,oklch(0.24_0.006_60),oklch(0.17_0.004_60))]',
                  tileRound,
                )}
              >
                <span
                  className={cn(
                    'px-3 text-center text-fg-subtle',
                    compact ? 'text-[0.58rem] leading-snug' : 'font-mono text-xs',
                  )}
                >
                  {shot.alt}
                </span>
                <span className="absolute left-1.5 top-1.5 rounded-full border border-warning/40 bg-warning/10 px-1.5 py-0.5 font-mono text-[0.48rem] uppercase tracking-[0.1em] text-warning">
                  Placeholder
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  triggerRef.current = e.currentTarget
                  setOpenIndex(real.findIndex((r) => r.src === shot.src))
                }}
                aria-label={`Open image: ${shot.alt}`}
                className={cn(
                  'group relative block aspect-[16/10] w-full overflow-hidden border border-border bg-surface-2 transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  tileRound,
                )}
              >
                {/* alt="" — the wrapping button already names it ("Open image: …") */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shot.src}
                  alt=""
                  width={shot.width}
                  height={shot.height}
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.03]"
                />
                <span
                  aria-hidden
                  className={cn(
                    'absolute grid place-items-center rounded-full border border-white/20 bg-black/45 text-white/90 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none',
                    compact ? 'bottom-1 right-1 size-5' : 'bottom-2.5 right-2.5 size-8',
                  )}
                >
                  <Maximize2 size={compact ? 10 : 15} aria-hidden />
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>

      {openIndex !== null && openIndex >= 0 && (
        <ImageLightbox
          images={real}
          index={openIndex}
          onClose={close}
          onIndexChange={setOpenIndex}
        />
      )}
    </>
  )
}
