'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown } from 'lucide-react'
import { useCanRender3D } from '@/hooks/useCanRender3D'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { BAKE_URL, MODEL_URL, POSTER, SCENE_VERSION, SLEDS_URL } from './scene/sceneConfig'
import { BEATS, CHAPTER_STILLS, CHAPTERS, clamp01, createStoryState, envelope, heroFrame, poseAt, updateStoryState } from './scene/story'

// three.js, R3F and the GLB never enter the first-load bundle.
const AIScene = dynamic(() => import('./scene/AIScene'), { ssr: false })

/** Give up on the 3D scene if it is not on screen this long after it starts loading. */
const SCENE_TIMEOUT_MS = 8000

/** Must match the story media query in home.css. */
const STORY_QUERY = '(prefers-reduced-motion: no-preference)'

const POSTER_ALT =
  'A dark 3D diorama of an AI system: GPU server racks feed a transformer model stack, helped by a retrieval store and agent tools; its output passes an evaluation gate before reaching production servers.'

/** Hover copy for the parts of the system, and the chapter each one flies to. */
const PARTS: Record<string, { title: string; line: string; at: number }> = {
  rack: { title: 'The rack', line: 'Five projects inside', at: CHAPTERS[0][1] },
  retrieval: { title: 'Retrieval', line: 'What the model gets to see', at: CHAPTERS[1][1] },
  model: { title: 'The model', line: 'It proposes, code decides', at: CHAPTERS[2][1] },
  gate: { title: 'Eval gate', line: 'What has to pass first', at: CHAPTERS[3][1] },
  production: { title: 'Production', line: 'Shipping, and undoing', at: CHAPTERS[4][1] },
}

/** The chapters' words: captions over the scene, or a row of stills with reduced motion. */
const RACK = { title: 'Five systems, each one opened up.', text: 'Two are my own agents. Three were built with companies.' }
const CAPTIONS = [
  { beat: 'retrieval', still: 'skills', side: 'left', title: 'It answers from sources, or not at all.',
    text: 'Keyword and embedding search together, then a check that every quote really is in the page it came from.' },
  { beat: 'model', still: 'build', side: 'left', title: 'The model proposes. Code decides.',
    text: 'Permissions, limits and refunds sit in code that a prompt cannot reach. People approve whatever costs money.' },
  { beat: 'gate', still: 'oss', side: 'left', title: 'Evals run on every change.',
    text: 'A prompt edit that breaks an old conversation fails in CI. I send fixes to the tools I use for this too, Promptfoo and Instructor.' },
  { beat: 'prod', still: 'production', side: 'left', title: 'Every release can be undone.',
    text: 'Migrations, webhooks and consent flows for national retail brands, each with its backup and rollback script.' },
] as const

export interface StoryProject {
  id: string
  short: string
}

/**
 * The home hero. On capable desktops it is a pinned, scroll-driven 3D story:
 * the camera follows one request through the system, and each stop says how
 * Hari builds that part. Everywhere else it is a normal hero with the poster.
 */
export function ScrollStory({ children, projects }: { children: ReactNode; projects: StoryProject[] }) {
  const section = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const chapters = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  const beats = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLOListElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const skip = useRef<HTMLAnchorElement>(null)
  const story = useRef(createStoryState())
  const liveRef = useRef(false)
  const redraw = useRef(() => {})

  const [intent, setIntent] = useState(false)
  // The home story is light enough for modern phones; low-memory, Save-Data,
  // reduced-motion and no-WebGL2 devices still get the poster.
  const decision = useCanRender3D(true, intent, true)
  const [ready, setReady] = useState(false)
  const [settled, setSettled] = useState(false)
  const [failed, setFailed] = useState(false)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const live = decision === '3d' && !failed
  const [mounted, setMounted] = useState(false)
  const [stills, setStills] = useState(false)

  // Intent: any interaction, or a quiet moment after load. Never competes with first paint.
  // The chapter stills are fetched first, so every stop has its picture before the 3D does;
  // the 3D itself costs main-thread time, so it waits for a touch or a long pause.
  useEffect(() => {
    let fired = false
    let timer = 0
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const
    const fire = () => {
      if (fired) return
      fired = true
      setStills(true)
      setIntent(true)
      events.forEach((e) => window.removeEventListener(e, fire))
    }
    events.forEach((e) => window.addEventListener(e, fire, { passive: true }))
    const onLoad = () => {
      setStills(true)
      timer = window.setTimeout(() => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(fire, { timeout: 2000 })
        else fire()
      }, 5000)
    }
    if (document.readyState === 'complete') onLoad()
    else window.addEventListener('load', onLoad)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('load', onLoad)
      events.forEach((e) => window.removeEventListener(e, fire))
    }
  }, [])

  useEffect(() => {
    const node = section.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(node)
    const onVisibility = () => setPageVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  useEffect(() => { liveRef.current = live && ready }, [live, ready])

  // Fetch the scene's files into the HTTP cache once the stills are requested: network only,
  // so the 3D is ready soon after the first touch. Skipped where the scene will not run.
  useEffect(() => {
    if (!stills || decision !== 'pending') return
    const timer = window.setTimeout(() => {
      for (const url of [MODEL_URL, BAKE_URL, SLEDS_URL]) fetch(url, { priority: 'low' }).catch(() => {})
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [stills, decision])

  // Start the scene only while the visitor is not mid-scroll. Setting up WebGL is the one
  // heavy main-thread moment; during a scroll it would freeze the captions. The poster
  // follows the camera frame meanwhile.
  useEffect(() => {
    if (!live || mounted) return
    let timer = window.setTimeout(() => setMounted(true), 250)
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setMounted(true), 250)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('scroll', onScroll)
    }
  }, [live, mounted])

  // A stalled download must not keep a phone waiting: the stills already tell the story.
  useEffect(() => {
    if (!live || !mounted || ready) return
    const timer = window.setTimeout(() => setFailed(true), SCENE_TIMEOUT_MS)
    return () => window.clearTimeout(timer)
  }, [live, mounted, ready])

  // Scroll → story state + DOM overlays, written directly (no per-frame React state).
  useEffect(() => {
    const media = window.matchMedia(STORY_QUERY)
    let raf = 0
    const apply = () => {
      raf = 0
      const node = section.current
      if (!node) return
      const vw = window.innerWidth
      const vh = window.innerHeight
      const state = story.current
      state.story = media.matches
      const rect = node.getBoundingClientRect()
      const p = state.story ? clamp01(-rect.top / Math.max(1, rect.height - vh)) : 0
      updateStoryState(state, p, vw, vh)
      if (!state.story) {
        for (const el of [hero.current, frame.current]) el?.removeAttribute('style')
        chapters.current?.querySelectorAll('img').forEach((img) => img.removeAttribute('style'))
        return
      }
      const heroK = envelope(p, BEATS.hero)
      if (hero.current) {
        hero.current.style.opacity = String(heroK)
        hero.current.style.transform = `translate3d(0, ${(-(1 - heroK) * 40).toFixed(1)}px, 0)`
        hero.current.style.visibility = heroK < 0.01 ? 'hidden' : 'visible'
      }
      let scrim = 0
      let scrimRight = 0
      let scrimAll = 0
      beats.current?.querySelectorAll<HTMLElement>('[data-beat]').forEach((el) => {
        const id = el.dataset.beat ?? ''
        const k = envelope(p, BEATS[id as keyof typeof BEATS] ?? [0, 0, 0, 0])
        el.style.opacity = k.toFixed(3)
        el.style.transform = `translate3d(0, ${((1 - k) * 22).toFixed(1)}px, 0)`
        el.style.visibility = k < 0.01 ? 'hidden' : 'visible'
        if (el.classList.contains('beat--left')) scrim = Math.max(scrim, k)
        else scrimRight = Math.max(scrimRight, k)
        scrimAll = Math.max(scrimAll, k)
      })
      // The project whose sled is out of the rack is the one marked in the list.
      const out = state.sleds.findIndex((k) => k > 0.5)
      beats.current?.querySelectorAll('[data-sled]').forEach((el, i) => el.toggleAttribute('data-out', i === out))
      // A soft shade behind left-hand captions keeps them readable over the scene.
      beats.current?.style.setProperty('--scrim', scrim.toFixed(3))
      beats.current?.style.setProperty('--scrim-right', scrimRight.toFixed(3))
      beats.current?.style.setProperty('--scrim-all', scrimAll.toFixed(3))
      // Progress rail: show once the story starts, mark the current chapter.
      if (rail.current) {
        const railK = clamp01((p - 0.075) / 0.05) * (1 - clamp01((p - 0.97) / 0.03))
        rail.current.style.opacity = String(railK)
        rail.current.style.visibility = railK < 0.01 ? 'hidden' : 'visible'
        // The skip link appears once the story starts (the hero already has 'See the work').
        if (skip.current) {
          skip.current.style.opacity = String(railK)
          skip.current.style.visibility = railK < 0.01 ? 'hidden' : 'visible'
        }
        let current = -1
        CHAPTERS.forEach(([, at], i) => { if (p >= at - 0.07) current = i })
        rail.current.querySelectorAll('li').forEach((li, i) => li.toggleAttribute('data-current', i === current))
      }
      // Without the live scene, each chapter has its own still (once downloaded); between
      // them the poster follows the camera frame (a gentle zoom).
      let covered = 0
      chapters.current?.querySelectorAll('img').forEach((img, i) => {
        const [a, , , d] = CHAPTER_STILLS[i].window
        const k = img.complete && img.naturalWidth ? envelope(p, CHAPTER_STILLS[i].window) : 0
        covered = Math.max(covered, k)
        img.style.opacity = k.toFixed(3)
        img.style.visibility = k < 0.01 ? 'hidden' : 'visible'
        img.style.transform = `scale(${(1.02 + 0.07 * clamp01((p - a) / (d - a))).toFixed(4)})`
      })
      if (frame.current) {
        frame.current.style.opacity = (1 - covered).toFixed(3)
        const f = liveRef.current ? heroFrame(vw, vh) : poseAt(p, vw, vh).frame
        Object.assign(frame.current.style, { left: `${f.x}px`, top: `${f.y}px`, width: `${f.w}px`, height: `${f.h}px` })
      }
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(apply) }
    redraw.current = schedule
    apply()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
    }
  }, [])

  const jump = useCallback((progress: number) => {
    const node = section.current
    if (!node) return
    const top = node.getBoundingClientRect().top + window.scrollY
    window.scrollTo({ top: top + progress * (node.offsetHeight - window.innerHeight), behavior: 'smooth' })
  }, [])

  const onHover = useCallback((hit: { id: string; x: number; y: number } | null) => {
    const el = tip.current
    if (!el) return
    const part = hit ? PARTS[hit.id] : undefined
    if (!hit || !part) {
      el.dataset.show = 'false'
      return
    }
    if (el.dataset.part !== hit.id) {
      el.dataset.part = hit.id
      el.querySelector('strong')!.textContent = part.title
      el.querySelector('span')!.textContent = part.line
    }
    el.dataset.show = 'true'
    el.style.transform = `translate3d(${hit.x + 16}px, ${hit.y + 18}px, 0)`
  }, [])
  const onPick = useCallback((id: string) => {
    const part = PARTS[id]
    if (part) jump(part.at)
  }, [jump])

  const onReady = useCallback(() => {
    setReady(true)
    window.setTimeout(() => setSettled(true), 900)
  }, [])
  // Also called when the GPU context is lost (low memory): back to the stills, never a blank stage.
  const onFail = useCallback(() => setFailed(true), [])

  return (
    <section ref={section} className="story" aria-labelledby="hero-title">
      <div className="story__sticky">
        <div ref={hero} className="story__hero">
          {children}
          {/* Fades with the hero copy; "Skip to the work" takes its place once the story starts. */}
          <div className="story__cue" aria-hidden>
            <span>Scroll</span>
            <i />
          </div>
        </div>

        <div className="story__stage hero-stage" data-state={live ? (ready ? 'live' : 'loading') : 'poster'}>
          <div ref={frame} className="story__frame">
            <picture>
              <source media="(max-width: 767px)" srcSet={POSTER.small} type="image/webp" />
              <img
                src={POSTER.src}
                alt={POSTER_ALT}
                width={POSTER.width}
                height={POSTER.height}
                fetchPriority="high"
                decoding="async"
                className="hero-stage__poster"
                style={{ opacity: settled && live ? 0 : 1 }}
              />
            </picture>
          </div>
          {/* One full-stage still per chapter; the live scene fades in over them. */}
          <div ref={chapters} className="story__chapters" aria-hidden>
            {stills && CHAPTER_STILLS.map(({ id }) => (
              <picture key={id}>
                <source media="(max-width: 899px)" srcSet={`/posters/chapters/${id}-tall-${SCENE_VERSION}.webp`} type="image/webp" />
                <img src={`/posters/chapters/${id}-wide-${SCENE_VERSION}.webp`} alt="" decoding="async" fetchPriority="low"
                  onLoad={() => redraw.current()} />
              </picture>
            ))}
          </div>
          {live && mounted && (
            <div className="hero-stage__canvas" style={{ opacity: ready ? 1 : 0 }}>
              <ErrorBoundary fallback={null} onError={onFail}>
                <AIScene active={inView && pageVisible} story={story} onReady={onReady} onDegrade={onFail}
                  onHover={onHover} onPick={onPick} />
              </ErrorBoundary>
            </div>
          )}
        </div>

        {/* Story captions. Hidden from assistive tech: the sections below hold the full text. */}
        <div ref={beats} className="story__beats" aria-hidden>
          <div className="beat beat--right" data-beat="rack">
            <p className="beat__title">{RACK.title}</p>
            <ol className="beat__projects">
              {projects.map((project) => (
                <li key={project.id} data-sled>{project.short}</li>
              ))}
            </ol>
          </div>
          {CAPTIONS.map((caption) => (
            <div key={caption.beat} className={`beat beat--${caption.side}`} data-beat={caption.beat}>
              <p className="beat__title">{caption.title}</p>
              <p className="beat__text">{caption.text}</p>
            </div>
          ))}
        </div>

        <nav className="story__rail" aria-label="Story chapters">
          <ol ref={rail}>
            {CHAPTERS.map(([label, at]) => (
              <li key={label}>
                <button type="button" onClick={() => jump(at)}>
                  <span className="story__rail-dot" aria-hidden />
                  <span className="story__rail-label">{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        {/* Hover hint (pointer only; keyboard users have the chapter rail and the sections). */}
        <div ref={tip} className="scene-tip" data-show="false" aria-hidden>
          <strong />
          <span />
          <em>Click to fly in</em>
        </div>

        <div className="story__stills">
          <h2 className="sr-only">The system, in five stops</h2>
          {/* A scrollable region must be keyboard-focusable (axe: scrollable-region-focusable). */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <div className="story__stills-scroller" tabIndex={0} role="region" aria-label="The system, in five stops">
          <ol>
            {[{ still: 'work', ...RACK }, ...CAPTIONS].map((stop) => (
              <li key={stop.still}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/posters/chapters/${stop.still}-${SCENE_VERSION}.webp`} alt="" width={800} height={692}
                  loading="lazy" decoding="async" />
                <h3 className="story__still-title">{stop.title}</h3>
                <p className="story__still-text">{stop.text}</p>
              </li>
            ))}
          </ol>
          </div>
        </div>

        <a ref={skip} href="#work" className="story__skip">
          Skip to the work <ArrowDown size={14} aria-hidden />
        </a>
      </div>
    </section>
  )
}
