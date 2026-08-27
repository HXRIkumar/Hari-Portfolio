'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, Download, ChevronDown } from 'lucide-react'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { Cta } from '@/components/ui/Cta'
import { Chip } from '@/components/ui/Chip'
import { RoleSwitcher } from '@/components/landing/RoleSwitcher'
import { useCanRender3D } from '@/hooks/useCanRender3D'
import { cinematic } from '@/components/three/cinematic/progress'
import { smooth, range as rng } from '@/components/three/cinematic/stages'
import { screenRect } from '@/components/three/cinematic/screenRect'
import { Atmosphere } from '@/components/three/Atmosphere'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { workspace } from './scrub'
import { WorkspaceBrowser, type WorkspaceBrowserHandle } from './WorkspaceBrowser'
import { AppleLogo } from './AppleLogo'

// One neutral opener that works at any hour — this is the START of the experience,
// not a goodbye. (Intentionally no time-of-day branching.)
const GREETING = 'Welcome'

const SceneRoot = dynamic(() => import('@/components/three/SceneRoot'), { ssr: false })

// Track length, sized to the (short) in-screen content so scrolling feels normal.
// The OPENING keeps its SAME absolute scroll distance + timing as before — OPEN_END
// and the boot windows scale with this track, so opening speed is unchanged.
const TRACK_VH = 370
// OPEN_END: scroll fraction by which the laptop has flown in, opened, and powered.
//   (0.30 on a 370vh track ≈ the old 0.15 on 640vh — opening speed unchanged.)
const OPEN_END = 0.3
// ── IN-SCREEN CONTENT SCROLL SPEED — the knob to nudge ───────────────────────
// SCRUB_START → SCRUB_END is the page-scroll window mapped to the FULL in-screen
// content scroll. A SMALLER window = less page scroll per page = FASTER content.
// Measured against the current content height (~424px):
//   0.80 ≈ normal-website feel  (~1.2 page-px per content-px)   ← current
//   0.76 ≈ true 1:1            ·   0.72 ≈ slightly brisk
//   raise toward 0.85 for a more relaxed/heavier feel (~1.5:1)
// Just move SCRUB_END — the exit fills the rest, so there's never a dead gap.
const SCRUB_START = 0.59
const SCRUB_END = 0.8
const EXIT_START = SCRUB_END + 0.01
const EXIT_END = 1 // recede always completes at the track release — never a dark gap

/** The continuous hero → move/enlarge → open → power-on → in-screen browser flow. */
export function HomeExperience() {
  const decision = useCanRender3D()
  // If the canvas throws (GLB 404 / parse failure / WebGL context loss on create),
  // fall back to the flat workspace rather than the route error page. It carries
  // the same content, which is the whole point of the no-3D path already existing.
  const [sceneFailed, setSceneFailed] = useState(false)
  const onSceneError = useCallback(() => setSceneFailed(true), [])
  if (decision === '3d' && !sceneFailed) return <Workspace3D onSceneError={onSceneError} />
  return <FlatWorkspace />
}

function HeroIdentity() {
  return (
    <div className="page-container flex min-h-screen items-center">
      <div className="flex max-w-xl flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="shrink-0 overflow-hidden rounded-[var(--radius-lg)] border border-border-strong shadow-[0_18px_50px_-20px_oklch(0_0_0/0.7)]">
          <Image
            src="/images/hari.webp"
            alt="Hari K"
            width={300}
            height={394}
            priority
            className="h-[210px] w-[160px] object-cover grayscale-[0.1] [object-position:50%_18%] sm:h-[260px] sm:w-[200px]"
          />
        </div>
        <div>
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-fg-muted">
            <span className="text-success">●</span> Available for work
          </p>
          <h1
            className="mt-3 font-display font-bold tracking-tight text-fg"
            style={{ fontSize: 'clamp(2.5rem, 5vw, 3.75rem)', lineHeight: 0.95 }}
          >
            HARI K
          </h1>
          <p className="mt-2 text-xl font-medium text-fg sm:text-2xl">
            <RoleSwitcher roles={profile.roles} />
          </p>
          <p className="mt-4 max-w-sm text-balance text-sm leading-relaxed text-fg-muted">
            {profile.tagline}
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Cta href="/work" variant="primary">
              Explore Projects <ArrowRight size={16} aria-hidden />
            </Cta>
            <Cta href={profile.social.resumeUrl} variant="secondary" download>
              Download Resume <Download size={16} aria-hidden />
            </Cta>
          </div>
        </div>
      </div>
    </div>
  )
}

function Workspace3D({ onSceneError }: { onSceneError: () => void }) {
  const trackRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const appleRef = useRef<HTMLDivElement>(null)
  const greetRef = useRef<HTMLDivElement>(null)
  const browserRef = useRef<HTMLDivElement>(null)
  const browserApi = useRef<WorkspaceBrowserHandle | null>(null)

  // single scroll loop → drives 3D progress + browser scrub + overlay opacities (refs only)
  useEffect(() => {
    let raf = 0
    const applyRect = (el: HTMLDivElement | null) => {
      if (!el || !screenRect.ready) return
      el.style.left = `${screenRect.x}px`
      el.style.top = `${screenRect.y}px`
      el.style.width = `${screenRect.w}px`
      el.style.height = `${screenRect.h}px`
    }
    const tick = () => {
      const track = trackRef.current
      if (track) {
        // NOTE: page scroll is NEVER trapped — opening a project no longer locks
        // the page (the case study scrolls natively; see WorkspaceBrowser).
        {
          const rect = track.getBoundingClientRect()
          const scrollable = track.offsetHeight - window.innerHeight
          const tp = Math.min(1, Math.max(0, -rect.top / Math.max(1, scrollable)))

          cinematic.progress = Math.min(1, tp / OPEN_END)
          // content holds at top (scrub 0) until SCRUB_START, then scrubs through
          workspace.scrub = Math.min(1, Math.max(0, (tp - SCRUB_START) / (SCRUB_END - SCRUB_START)))

          const heroOp = 1 - smooth(rng(tp, 0, 0.1))
          // Boot dissolve — logo → greeting → content, each CLEARS before the next
          // peaks (a single continuous wake, never two things stacked on the screen).
          // Windows are scaled to the 370vh track so the boot keeps its SAME absolute
          // scroll positions/feel as before (usable browser by ~the same scroll point).
          // Apple logo loads on the waking screen as the lid opens, holds, then leaves.
          const appleOp = smooth(rng(tp, 0.14, 0.22)) * (1 - smooth(rng(tp, 0.31, 0.37)))
          // one quiet greeting whisper, in the logo's place once it's gone
          const greetOp = 0.8 * smooth(rng(tp, 0.34, 0.41)) * (1 - smooth(rng(tp, 0.45, 0.51)))
          // browser fades in as the greeting clears — one continuous handoff
          const browserOp = smooth(rng(tp, 0.47, 0.55))
          // exit: the WHOLE laptop recedes + fades; completes before the sticky release
          const exit = smooth(rng(tp, EXIT_START, EXIT_END))

          if (heroRef.current) {
            heroRef.current.style.opacity = String(heroOp)
            heroRef.current.style.pointerEvents = heroOp > 0.5 ? 'auto' : 'none'
          }
          if (appleRef.current) appleRef.current.style.opacity = String(appleOp * (1 - exit))
          if (greetRef.current) greetRef.current.style.opacity = String(greetOp * (1 - exit))
          if (browserRef.current) {
            // Only focusable/clickable once it's actually visible on screen —
            // `inert` removes the hidden browser's controls from the tab order so
            // keyboard users can't land on invisible tabs/buttons (a11y blocker).
            const interactive = browserOp > 0.6 && exit < 0.1
            browserRef.current.style.opacity = String(browserOp * (1 - exit))
            browserRef.current.style.pointerEvents = interactive ? 'auto' : 'none'
            browserRef.current.inert = !interactive
          }
          if (stageRef.current) {
            stageRef.current.style.opacity = String(1 - exit)
            stageRef.current.style.transform = `scale(${1 - exit * 0.08})`
          }
        }
        // browser + Apple logo + greeting always track the projected screen rect
        applyRect(browserRef.current)
        applyRect(appleRef.current)
        applyRect(greetRef.current)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // "Continue past the laptop" — scroll to the end of the track so the laptop
  // recedes and Journey/Contact come up (used when a case study scrolls to its end).
  const onContinue = () => {
    const track = trackRef.current
    if (!track) return
    const y = track.offsetTop + (track.offsetHeight - window.innerHeight)
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number) => void } }).__lenis
    if (lenis) lenis.scrollTo(y)
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  const onJump = (scrubFraction: number) => {
    const track = trackRef.current
    if (!track) return
    const scrollable = track.offsetHeight - window.innerHeight
    const tp = SCRUB_START + scrubFraction * (SCRUB_END - SCRUB_START)
    const y = track.offsetTop + tp * scrollable
    const lenis = (window as unknown as { __lenis?: { scrollTo: (y: number) => void } }).__lenis
    if (lenis) lenis.scrollTo(y)
    else window.scrollTo({ top: y, behavior: 'smooth' })
  }

  return (
    <section ref={trackRef} aria-label="Hari K — workspace" style={{ height: `${TRACK_VH}vh` }} className="relative">
      <div
        ref={stageRef}
        className="sticky top-0 h-screen w-full overflow-hidden"
        style={{ transformOrigin: 'center' }}
      >
        {/* dark-studio atmosphere — sits BEHIND the canvas so the screen stays clean */}
        <Atmosphere />

        {/* 3D laptop (no pointer events) */}
        <div className="pointer-events-none absolute inset-0">
          {/* fallback={null} keeps the stage empty for the one frame between the
              throw and HomeExperience swapping in <FlatWorkspace />. */}
          <ErrorBoundary onError={onSceneError} fallback={null}>
            <SceneRoot />
          </ErrorBoundary>
        </div>

        {/* hero identity + a quiet scroll cue near the Mac */}
        <div ref={heroRef} className="absolute inset-0">
          <HeroIdentity />
          <div className="pointer-events-none absolute bottom-10 left-0 right-0 flex flex-col items-center gap-1.5 text-fg-subtle">
            <span className="font-mono text-[0.62rem] uppercase tracking-[0.24em]">
              Scroll to explore
            </span>
            <ChevronDown
              size={15}
              aria-hidden
              className="animate-bounce motion-reduce:animate-none"
            />
          </div>
        </div>

        {/* Apple-logo power-on — centered on the black screen rect */}
        <div
          ref={appleRef}
          className="pointer-events-none absolute grid place-items-center opacity-0"
          aria-hidden
        >
          <AppleLogo />
        </div>

        {/* one quiet greeting whisper, centered on the screen between logo and content */}
        <div
          ref={greetRef}
          className="pointer-events-none absolute grid place-items-center opacity-0"
          aria-hidden
        >
          <span className="font-display text-[1.15rem] font-light tracking-wide text-fg/85">
            {GREETING}
          </span>
        </div>

        {/* the in-screen browser — fills the projected display rect edge-to-edge */}
        <div
          ref={browserRef}
          inert
          className="absolute overflow-hidden rounded-[8px] opacity-0"
        >
          <WorkspaceBrowser
            onReady={(h) => (browserApi.current = h)}
            onJump={onJump}
            onContinue={onContinue}
          />
        </div>
      </div>
    </section>
  )
}

/** Mobile / reduced-motion / no-WebGL: flat stacked sections, no 3D. Tuned for a
 *  real phone — readable type, clean spacing, real routes for projects. */
function FlatWorkspace() {
  return (
    <div className="page-container space-y-16 pb-20 pt-24 sm:space-y-24 sm:pt-28">
      <HeroIdentity />

      <section aria-labelledby="flat-about" className="space-y-6">
        <h2 id="flat-about" className="label-mono">About</h2>
        <p className="max-w-prose text-[0.95rem] leading-relaxed text-fg-muted sm:text-base">
          {profile.longBio[0]}
        </p>
        <div className="space-y-3">
          <p className="label-mono">Current Focus</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {profile.currentFocus.map((f) => (
              <li key={f} className="flex items-center gap-2 text-sm text-fg">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />
                {f}
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-3">
          <p className="label-mono">Selected Technologies</p>
          <ul className="flex flex-wrap gap-2">
            {profile.selectedTech.map((t) => (
              <li key={t}>
                <Chip>{t}</Chip>
              </li>
            ))}
          </ul>
        </div>
        {profile.openSource && (
          <div className="space-y-2">
            <p className="label-mono">Open Source</p>
            <a
              href={profile.openSource.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex flex-wrap items-baseline gap-x-2 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="font-mono text-sm text-fg group-hover:underline">
                {profile.openSource.label}
              </span>
              <span className="text-sm text-fg-muted">— {profile.openSource.description}</span>
            </a>
          </div>
        )}
      </section>

      <section aria-labelledby="flat-work" className="space-y-5">
        <h2 id="flat-work" className="label-mono">Selected work · {projects.length} projects</h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {projects.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/work/${p.slug}`}
                className="group block overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface-1 transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-surface-2">
                  {p.cover.placeholder ? (
                    <div className="grid size-full place-items-center bg-[radial-gradient(120%_120%_at_30%_20%,oklch(0.24_0.006_60),oklch(0.17_0.004_60))]">
                      <span className="font-display text-lg font-black text-fg/10">{p.title}</span>
                      <span className="absolute left-2 top-2 rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.1em] text-warning">
                        Placeholder
                      </span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.cover.src}
                      alt=""
                      width={p.cover.width}
                      height={p.cover.height}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover object-top transition-transform duration-300 motion-safe:group-hover:scale-[1.03]"
                    />
                  )}
                </div>
                <div className="p-4">
                  <p className="font-mono text-xs text-fg-subtle">
                    {p.year} · {p.role}
                  </p>
                  <h3 className="mt-1 text-base font-semibold text-fg">{p.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-fg-muted">{p.tagline}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
