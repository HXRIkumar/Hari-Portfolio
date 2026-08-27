'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCw, Lock } from 'lucide-react'
import { cn } from '@/lib/utils/cn'
import { AboutPanel, WorkPanel, CaseStudyPanel } from './panels'
import { getProject } from '@/content/projects'
import { workspace } from './scrub'

type SectionId = 'about' | 'work'
const SECTIONS: { id: SectionId; label: string; path: string }[] = [
  { id: 'about', label: 'About', path: '/about' },
  { id: 'work', label: 'Work', path: '/work' },
]
const DOMAIN = 'harik.dev'

export interface WorkspaceBrowserHandle {
  /** total scrollable distance of the inner document (px) — for the parent to size the track */
  getScrollRange: () => number
  /** scrub fraction (0–1) for a section's start — for tab jumps */
  scrubForSection: (id: SectionId) => number
}

/**
 * The "website inside a website" — driven by a `scrub` value (0–1) from the page
 * scroll, so About → Work flow as ONE continuous scroll. The tab bar is a
 * scroll-spy + jump; the address pill mirrors the route. Opening a project shows
 * a case study that scrolls NATIVELY (data-lenis-prevent) — the page is never
 * locked: scroll the content fully, and scrolling past its end (or the cue
 * button) continues down the page via onContinue. Back returns to the grid.
 */
export function WorkspaceBrowser({
  onReady,
  onJump,
  onContinue,
}: {
  onReady?: (h: WorkspaceBrowserHandle) => void
  onJump?: (scrubFraction: number) => void
  onContinue?: () => void
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const docRef = useRef<HTMLDivElement>(null)
  const csRef = useRef<HTMLDivElement>(null)
  const chainGuard = useRef(false)
  const sectionRefs = useRef<Record<SectionId, HTMLElement | null>>({
    about: null,
    work: null,
  })
  const rangeRef = useRef(1)
  // the element that opened the current case study — focus returns here on close
  const lastTriggerRef = useRef<HTMLElement | null>(null)
  const prevOpenRef = useRef<string | null>(null)
  const [activeId, setActiveId] = useState<SectionId>('about')
  const [openSlug, setOpenSlug] = useState<string | null>(null)

  const measure = () => {
    const vp = viewportRef.current
    const doc = docRef.current
    if (!vp || !doc) return
    rangeRef.current = Math.max(1, doc.scrollHeight - vp.clientHeight)
  }
  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (docRef.current) ro.observe(docRef.current)
    if (viewportRef.current) ro.observe(viewportRef.current)
    return () => ro.disconnect()
  }, [])

  const scrubForSection = (id: SectionId) => {
    const el = sectionRefs.current[id]
    if (!el || rangeRef.current <= 0) return 0
    return Math.min(1, Math.max(0, el.offsetTop / rangeRef.current))
  }

  useEffect(() => {
    onReady?.({ getScrollRange: () => rangeRef.current, scrubForSection })
  }, [onReady])

  // rAF: read shared scrub, translate the document imperatively (no re-render),
  // and only setState the active section when it actually changes.
  useEffect(() => {
    let raf = 0
    let lastActive: SectionId = 'about'
    const tick = () => {
      const vp = viewportRef.current
      const doc = docRef.current
      const range = rangeRef.current
      if (vp && doc) {
        const scrub = Math.min(1, Math.max(0, workspace.scrub))
        doc.style.transform = `translate3d(0, ${-scrub * range}px, 0)`
        const center = scrub * range + vp.clientHeight / 2
        let current: SectionId = 'about'
        for (const s of SECTIONS) {
          const el = sectionRefs.current[s.id]
          if (el && el.offsetTop <= center) current = s.id
        }
        if (current !== lastActive) {
          lastActive = current
          setActiveId(current)
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  const path = openSlug ? `/work/${openSlug}` : (SECTIONS.find((s) => s.id === activeId)?.path ?? '/')

  // announced to screen readers when the state-driven workspace changes (no real
  // route navigation happens here, so Next's route announcer never fires)
  const liveMessage = openSlug
    ? `Opened case study: ${getProject(openSlug)?.title ?? openSlug}`
    : `${SECTIONS.find((s) => s.id === activeId)?.label ?? ''} section`

  function openProject(slug: string) {
    // remember the trigger so focus can return to it when the study closes
    lastTriggerRef.current = (document.activeElement as HTMLElement) ?? null
    setOpenSlug(slug)
  }
  function back() {
    setOpenSlug(null)
  }

  // Focus management: on open, start the study at the top + move focus into it
  // (the title, so SR users land on the new content); on close, return focus to
  // the project button that opened it. preventScroll keeps the projected browser
  // rect from yanking the page.
  useEffect(() => {
    const was = prevOpenRef.current
    prevOpenRef.current = openSlug
    if (openSlug && csRef.current) {
      csRef.current.style.transform = ''
      csRef.current.scrollTop = 0
      csRef.current.querySelector<HTMLElement>('[data-cs-focus]')?.focus({ preventScroll: true })
    } else if (!openSlug && was) {
      lastTriggerRef.current?.focus({ preventScroll: true })
      lastTriggerRef.current = null
    }
  }, [openSlug])

  // Edge-chaining so the user is NEVER trapped: the case study scrolls natively;
  // scrolling DOWN past its end continues the page (onContinue), scrolling UP past
  // its top returns to the work grid. A short guard prevents repeat firing.
  function onCaseWheel(e: React.WheelEvent<HTMLDivElement>) {
    const el = csRef.current
    if (!el) return
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2
    const atTop = el.scrollTop <= 0
    if (e.deltaY > 0 && atBottom && !chainGuard.current) {
      chainGuard.current = true
      onContinue?.()
      setTimeout(() => (chainGuard.current = false), 700)
    } else if (e.deltaY < 0 && atTop && !chainGuard.current) {
      chainGuard.current = true
      back()
      setTimeout(() => (chainGuard.current = false), 500)
    }
  }

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden rounded-[var(--radius-md)] border border-border bg-bg"
      role="group"
      aria-label="Hari K — workspace browser"
    >
      {/* announces state-driven section/case-study changes to screen readers */}
      <div className="sr-only" aria-live="polite" role="status">
        {liveMessage}
      </div>

      {/* titlebar: lights + tabs — chrome kept very thin so it recedes (#4) */}
      <div className="flex shrink-0 items-center gap-2 border-b border-border bg-surface-2/80 px-2.5 pt-1">
        <div aria-hidden className="flex items-center gap-1 pb-1">
          <span className="size-1.5 rounded-full bg-[#ff5f57]" />
          <span className="size-1.5 rounded-full bg-[#febc2e]" />
          <span className="size-1.5 rounded-full bg-[#28c840]" />
        </div>
        {/* These jump/scroll-spy to sections (they don't reveal panels), so they
            are a labelled group of buttons, not an ARIA tablist. */}
        <nav aria-label="Sections" className="flex items-end gap-0.5">
          {SECTIONS.map((s) => {
            const active = s.id === activeId && !openSlug
            return (
              <button
                key={s.id}
                type="button"
                aria-current={active ? 'true' : undefined}
                onClick={() => {
                  lastTriggerRef.current = null
                  back()
                  onJump?.(scrubForSection(s.id))
                }}
                className={cn(
                  'rounded-t-[var(--radius-sm)] px-2 py-0.5 font-mono text-[0.58rem] tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  active ? 'bg-bg text-fg' : 'text-fg-subtle hover:bg-bg/40 hover:text-fg-muted',
                )}
              >
                {s.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* toolbar: nav + address pill */}
      <div className="flex shrink-0 items-center gap-1.5 border-b border-border bg-surface-1 px-2 py-0.5">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={back}
            disabled={!openSlug}
            aria-label="Back"
            className="grid size-4 place-items-center rounded text-fg-muted transition-colors enabled:hover:bg-surface-3 enabled:hover:text-fg disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <ChevronLeft size={11} aria-hidden />
          </button>
          <button type="button" disabled aria-label="Forward" className="grid size-4 place-items-center rounded text-fg-muted opacity-30">
            <ChevronRight size={11} aria-hidden />
          </button>
          <span className="grid size-4 place-items-center text-fg-subtle">
            <RotateCw size={9} aria-hidden />
          </span>
        </div>
        <div className="flex min-w-0 flex-1 items-center gap-1 rounded-full border border-border bg-bg px-2 py-0.5">
          <Lock size={8} aria-hidden className="shrink-0 text-success" />
          <span className="truncate font-mono text-[0.58rem] text-fg-muted">
            {DOMAIN}
            <span className="text-fg-subtle">{path}</span>
          </span>
        </div>
      </div>

      {/* viewport: scrub-translated document, or case-study overlay */}
      <div ref={viewportRef} className="relative min-h-0 flex-1 overflow-hidden">
        {openSlug ? (
          <div
            key="case-study"
            ref={csRef}
            data-lenis-prevent
            onWheel={onCaseWheel}
            className="absolute inset-0 overflow-y-auto overscroll-contain px-4 py-5 sm:px-5"
          >
            <CaseStudyPanel slug={openSlug} onBack={back} onContinue={onContinue} />
          </div>
        ) : (
          <div key="scrub-doc" ref={docRef} className="px-4 py-5 will-change-transform sm:px-5">

            <section
              ref={(el) => {
                sectionRefs.current.about = el
              }}
              className="pb-8"
            >
              <AboutPanel />
            </section>
            <section
              ref={(el) => {
                sectionRefs.current.work = el
              }}
              className="pb-5"
            >
              <WorkPanel onOpen={openProject} />
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
