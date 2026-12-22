'use client'

import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowDown } from 'lucide-react'
import { useCanRender3D } from '@/hooks/useCanRender3D'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import { POSTER, SCENE_VERSION } from './scene/sceneConfig'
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
  rack: { title: 'The rack', line: 'Five projects inside', at: 0.2 },
  retrieval: { title: 'Retrieval', line: 'The skills I bring', at: 0.56 },
  model: { title: 'The model', line: 'How I build', at: 0.74 },
  gate: { title: 'Eval gate', line: 'Open source', at: 0.855 },
  production: { title: 'Production', line: 'Where I work now', at: 0.935 },
}

/** Phones and reduced motion get the story as stills captured from the live scene. */
const STILLS = [
  { id: 'work', kicker: '01 · Work', title: 'Five projects. One rack.', text: 'From live retail integrations to a CAD tool and a vision prototype.' },
  { id: 'skills', kicker: '02 · Skills', title: 'What I bring to the context.', text: 'LLM apps and agents, evals, Python and TypeScript, Postgres, Cloud Run.' },
  { id: 'build', kicker: '03 · How I build', title: 'Grounded. Gated. Measured.', text: 'Agents cite real data. Risky steps wait for a human. Nothing ships without evals.' },
  { id: 'oss', kicker: '04 · Open source', title: 'Checked before it ships.', text: 'Upstream fixes in Promptfoo and Instructor.' },
  { id: 'production', kicker: '05 · Production', title: 'Shipped at Xeno.', text: 'Loyalty sites, data pipelines and AI agents for national retail brands, every change with a rollback.' },
]

export interface StoryCard {
  id: string
  org: string
  title: string
  highlight: string
  status: string
  problem: string
  built: string
  learned: string
}

/**
 * The home hero. On capable desktops it is a pinned, scroll-driven 3D story:
 * the camera follows one request through the system, and each stop says
 * something about Hari — the rack holds his work, the retrieval store his
 * skills, the model how he builds, the eval gate his open source, production
 * his current role. Everywhere else it is a normal hero with the poster.
 */
export function ScrollStory({ children, cards, skills }: { children: ReactNode; cards: StoryCard[]; skills: string[] }) {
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
  // The chapter stills are fetched first, so every stop has its picture before the 3D does.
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
      }, 1500)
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
        const k = id.startsWith('card-') ? state.cards[Number(id.slice(5))] ?? 0
          : envelope(p, BEATS[id as keyof typeof BEATS] ?? [0, 0, 0, 0])
        el.style.opacity = k.toFixed(3)
        el.style.transform = `translate3d(0, ${((1 - k) * 22).toFixed(1)}px, 0)`
        el.style.visibility = k < 0.01 ? 'hidden' : 'visible'
        if (el.classList.contains('beat--left')) scrim = Math.max(scrim, k)
        else if (!el.classList.contains('beat--card')) scrimRight = Math.max(scrimRight, k)
        scrimAll = Math.max(scrimAll, k)
      })
      // A soft shade behind left-hand captions keeps them readable over the scene.
      beats.current?.style.setProperty('--scrim', scrim.toFixed(3))
      beats.current?.style.setProperty('--scrim-right', scrimRight.toFixed(3))
      beats.current?.style.setProperty('--scrim-all', scrimAll.toFixed(3))
      // Progress rail: show once the story starts, mark the current chapter.
      if (rail.current) {
        const railK = clamp01((p - 0.05) / 0.04) * (1 - clamp01((p - 0.97) / 0.03))
        rail.current.style.opacity = String(railK)
        rail.current.style.visibility = railK < 0.01 ? 'hidden' : 'visible'
        // The skip link appears once the story starts (the hero already has 'See the work').
        if (skip.current) {
          skip.current.style.opacity = String(railK)
          skip.current.style.visibility = railK < 0.01 ? 'hidden' : 'visible'
        }
        let current = -1
        CHAPTERS.forEach(([, at], i) => { if (p >= at - 0.09) current = i })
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
                  onLoad={() => window.dispatchEvent(new Event('scroll'))} />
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

        {/* Story captions: short restatements of the sections below (which hold the full text). */}
        <div ref={beats} className="story__beats" aria-hidden>
          <div className="beat beat--right" data-beat="rack">
            <p className="beat__kicker">01 · Work</p>
            <p className="beat__title">Five projects.<br />One rack.</p>
            <p className="beat__text">Each sled is something I built. Keep scrolling.</p>
          </div>
          {cards.map((card, k) => (
            <div key={card.id} className="beat beat--right beat--card" data-beat={`card-${k}`}>
              <p className="beat__kicker">{String(k + 1).padStart(2, '0')} / 05 · {card.org}</p>
              <p className="beat__title">{card.title}</p>
              <dl className="beat__rows">
                <div><dt>Problem</dt><dd>{card.problem}</dd></div>
                <div><dt>Built</dt><dd>{card.built}</dd></div>
                <div className="beat__result"><dt>Result</dt><dd>{card.highlight}</dd></div>
                <div><dt>Learned</dt><dd>{card.learned}</dd></div>
              </dl>
              <p className="beat__status">{card.status}</p>
            </div>
          ))}
          <div className="beat beat--left" data-beat="skills">
            <p className="beat__kicker">02 · Skills</p>
            <p className="beat__title">What I bring to the context.</p>
            <ul className="beat__chips">
              {skills.map((skill) => <li key={skill}>{skill}</li>)}
            </ul>
          </div>
          <div className="beat beat--left" data-beat="model">
            <p className="beat__kicker">03 · How I build</p>
            <p className="beat__title">Grounded. Gated. Measured.</p>
            <p className="beat__text">Agents read real data and cite it. Risky steps wait for a human. Nothing ships without evals.</p>
          </div>
          <div className="beat beat--left" data-beat="gate">
            <p className="beat__kicker">04 · Open source</p>
            <p className="beat__title">Checked before it ships.</p>
            <p className="beat__text">Upstream fixes in Promptfoo and Instructor, the tools that test and structure LLM output.</p>
          </div>
          <div className="beat beat--left" data-beat="prod">
            <p className="beat__kicker">05 · Production</p>
            <p className="beat__title">Shipped at Xeno.</p>
            <p className="beat__text">Loyalty sites, data pipelines and AI agents for national retail brands, every change with a rollback.</p>
          </div>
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
            {STILLS.map((still) => (
              <li key={still.id}>
                <picture>
                  <img src={`/posters/chapters/${still.id}-${SCENE_VERSION}.webp`} alt="" width={800} height={692}
                    loading="lazy" decoding="async" />
                </picture>
                <p className="beat__kicker">{still.kicker}</p>
                <h3 className="story__still-title">{still.title}</h3>
                <p className="story__still-text">{still.text}</p>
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
