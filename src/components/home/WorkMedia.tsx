'use client'

import { useEffect, useRef } from 'react'
import type { CaseStudyMedia } from '@/content/case-studies'

/**
 * A Work card's clip. Nothing downloads until the first play (preload="none" + poster).
 * Silent clips loop only while on screen, and never under reduced motion (they get
 * controls instead). A clip with sound never autoplays and always has controls.
 */
export function WorkMedia({ media }: { media: CaseStudyMedia }) {
  const video = useRef<HTMLVideoElement>(null)
  const silent = !media.sound

  useEffect(() => {
    const el = video.current
    if (!el || !silent) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (still.matches) {
      el.controls = true
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.play().catch(() => {
            el.controls = true
          })
        } else el.pause()
      },
      { threshold: 0.35 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [silent])

  const style = { aspectRatio: `${media.width} / ${media.height}` }

  if (media.kind === 'image') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={media.src} alt={media.alt} width={media.width} height={media.height} loading="lazy" decoding="async"
        className="card__media" style={style} />
    )
  }

  if (silent) {
    return (
      <video ref={video} className="card__media" style={style} src={media.src} poster={media.poster}
        width={media.width} height={media.height} preload="none" muted loop playsInline aria-label={media.alt} />
    )
  }

  return (
    // The recorded calls are described in full by the label; a captions file is still to come.
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <video className="card__media" style={style} src={media.src} poster={media.poster} width={media.width}
      height={media.height} preload="none" controls playsInline aria-label={media.alt} />
  )
}
