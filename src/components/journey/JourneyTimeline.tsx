'use client'

import { useEffect, useRef } from 'react'
import { journey } from '@/content/journey'
import { Chip } from '@/components/ui/Chip'
import { Reveal } from '@/components/motion/Reveal'
import { usePrefsStore } from '@/stores/usePrefsStore'
import { cn } from '@/lib/utils/cn'

/**
 * Scroll-driven journey (2023 → 2026). A vertical progress line draws via GSAP
 * ScrollTrigger as you scroll; stage cards reveal on enter. Under reduced motion
 * the line is shown full and cards appear immediately (Reveal handles that).
 */
export function JourneyTimeline() {
  const prefersReducedMotion = usePrefsStore((s) => s.prefersReducedMotion)
  const sectionRef = useRef<HTMLDivElement>(null)
  const fillRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const fill = fillRef.current
    const section = sectionRef.current
    if (!fill || !section) return

    if (prefersReducedMotion) {
      fill.style.transform = 'scaleY(1)'
      return
    }

    let cleanup: (() => void) | undefined
    let cancelled = false
    void (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ])
      if (cancelled) return
      gsap.registerPlugin(ScrollTrigger)
      const tween = gsap.fromTo(
        fill,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 60%',
            end: 'bottom 70%',
            scrub: true,
          },
        },
      )
      cleanup = () => {
        tween.scrollTrigger?.kill()
        tween.kill()
      }
    })()

    return () => {
      cancelled = true
      cleanup?.()
    }
  }, [prefersReducedMotion])

  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      ref={sectionRef}
      className="scroll-mt-24 py-20 sm:py-28"
    >
      <div className="page-container">
        <header className="mb-12 max-w-2xl">
          <p className="label-mono mb-3">Journey</p>
          <h2 id="journey-title" className="text-3xl font-bold text-fg sm:text-4xl">
            From foundations to production AI
          </h2>
        </header>

        <div className="relative pl-8 sm:pl-10">
          {/* progress rail */}
          <div
            aria-hidden
            className="absolute bottom-2 left-[7px] top-2 w-px bg-border sm:left-[11px]"
          >
            <span
              ref={fillRef}
              className="absolute inset-0 block origin-top bg-gradient-to-b from-glow/70 to-accent/60"
              style={{ transform: 'scaleY(0)' }}
            />
          </div>

          {/* Growth: earlier years sit quieter/smaller; the present (2026) is the peak. */}
          <ol className="space-y-10 sm:space-y-12">
            {journey.map((stage, i) => {
              const n = journey.length
              const isNow = i === n - 1
              const titleCls = isNow
                ? 'text-2xl font-bold text-fg sm:text-3xl'
                : i === n - 2
                  ? 'text-xl font-semibold text-fg'
                  : i === 0
                    ? 'text-base font-semibold text-fg-subtle'
                    : 'text-lg font-semibold text-fg-muted'
              return (
                <Reveal as="li" key={stage.year} delay={i * 80} className="relative">
                  {/* node — grows + lights up at the present */}
                  <span
                    aria-hidden
                    className="absolute -left-8 top-2 grid size-4 place-items-center sm:-left-10"
                  >
                    <span
                      className={cn(
                        'rounded-full',
                        isNow
                          ? 'size-3 bg-accent ring-4 ring-accent/15'
                          : 'size-2.5 border border-border-strong bg-surface-3',
                      )}
                    />
                  </span>

                  <div className="flex items-center gap-2.5">
                    <p
                      className={cn(
                        'font-mono tracking-[0.1em]',
                        isNow ? 'text-base text-accent' : 'text-sm text-fg-subtle',
                      )}
                    >
                      {stage.year}
                    </p>
                    {isNow && (
                      <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.14em] text-accent">
                        Now
                      </span>
                    )}
                  </div>
                  <h3 className={cn('mt-1', titleCls)}>{stage.title}</h3>
                  <p
                    className={cn(
                      'mt-2 max-w-2xl text-balance leading-relaxed',
                      isNow ? 'text-fg-muted' : 'text-fg-subtle',
                    )}
                  >
                    {stage.body}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {stage.highlights.map((h) => (
                      <li key={h}>
                        <Chip>{h}</Chip>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              )
            })}
          </ol>
        </div>
      </div>
    </section>
  )
}
