'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowRight,
  Command,
  Maximize2,
  Minimize2,
  RotateCcw,
  MousePointer2,
  Video,
  Pause,
  Play,
  Plus,
} from 'lucide-react'
import { useCanRender3D } from '@/hooks/useCanRender3D'
import { ErrorBoundary } from '@/components/errors/ErrorBoundary'
import type { CameraMode, StudioPhase } from './OfficeScene'
import { DeskGuide } from './DeskGuide'
import { StudioContactDialog, warmContact } from './StudioContactDialog'
import { deskStops, type DeskStop } from './desk-guide'
import type { AppId } from './desktop-model'
import './studio.css'
import './desk-guide.css'

const OfficeScene = dynamic(() => import('./OfficeScene'), { ssr: false })
// Keep the desktop's window manager, app content and animation library outside
// the landing bundle. SSR stays enabled so /os still sends useful desktop HTML.
const MacDesktop = dynamic(() => import('./MacDesktop').then((module) => module.MacDesktop), {
  ssr: true,
  loading: () => <DesktopLoadState />,
})

function warmDesktop() {
  // A failed speculative request must not throw an unhandled rejection. The
  // actual render is guarded below and gives visitors a usable fallback.
  void import('./MacDesktop').catch(() => undefined)
}

function DesktopLoadState({ failed = false }: { failed?: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (failed) heading.current?.focus({ preventScroll: true })
  }, [failed])

  return <section aria-label={failed ? 'Desktop unavailable' : 'Opening desktop'}
    style={{ display: 'grid', placeContent: 'center', height: '100%', padding: '32px', background: 'var(--studio-cloud)', color: 'var(--studio-ink)' }}>
    <div style={{ maxWidth: '360px' }}>
      <h2 ref={heading} tabIndex={failed ? -1 : undefined}
        style={{ fontFamily: 'var(--mac-font)', fontSize: '25px', lineHeight: 1.2, fontWeight: 500 }}>
        {failed ? 'The desktop couldn’t open.' : 'Make yourself at home.'}
      </h2>
      <p role={failed ? 'alert' : 'status'} style={{ marginTop: '14px', color: 'var(--studio-muted)', lineHeight: 1.7 }}>
        {failed ? 'A required file didn’t load. Your projects and contact page are still available.' : 'Opening the desktop… You can also go straight to the work.'}
      </p>
      <nav aria-label="Portfolio without the desktop" style={{ display: 'flex', gap: '20px', marginTop: '22px', flexWrap: 'wrap' }}>
        {/* Full-page links remain usable even if an application chunk failed. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/work" style={{ textDecoration: 'underline', textUnderlineOffset: '4px', minHeight: '32px', display: 'inline-flex', alignItems: 'center' }}>Read the case studies</a>
        <a href="/contact" style={{ textDecoration: 'underline', textUnderlineOffset: '4px', minHeight: '32px', display: 'inline-flex', alignItems: 'center' }}>Contact Hari</a>
      </nav>
      {failed && <button onClick={() => window.location.reload()}
        style={{ marginTop: '22px', padding: '8px 14px', minHeight: '40px', borderRadius: '8px', background: 'var(--studio-ink)', color: '#fff' }}>Try again</button>}
    </div>
  </section>
}

function StudioClock() {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return <time className="studio-clock" dateTime={now?.toISOString()} aria-label="Current time in India">
    {now ? now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour12: false }) : '—:—:—'}
    <span> IST</span>
  </time>
}

export function StudioExperience({
  initialDesktop = false,
  projectCount,
}: {
  initialDesktop?: boolean
  projectCount: number
}) {
  const [sceneIntent, setSceneIntent] = useState(false)
  const decision = useCanRender3D(!initialDesktop, sceneIntent)
  const router = useRouter()
  const [phase, setPhase] = useState<StudioPhase>(initialDesktop ? 'desktop' : 'office')
  const [loadScene, setLoadScene] = useState(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [expanded, setExpanded] = useState(initialDesktop)
  const [bypassed, setBypassed] = useState(false)
  const [cameraMode, setCameraMode] = useState<CameraMode>('automatic')
  const [motionPaused, setMotionPaused] = useState(false)
  const [discovery, setDiscovery] = useState<DeskStop | null>(null)
  const [contactOpen, setContactOpen] = useState(false)
  const [initialApp, setInitialApp] = useState<AppId | undefined>()
  const guideButton = useRef<HTMLButtonElement>(null)
  const markers = useRef<HTMLDivElement>(null)
  const display = useRef<HTMLDivElement>(null)
  const enterButton = useRef<HTMLButtonElement>(null)
  const direct = initialDesktop || decision === 'poster' || failed || bypassed
  const onReady = useCallback(() => setReady(true), [])
  const onEntered = useCallback(() => setPhase('desktop'), [])
  const onError = useCallback(() => {
    setFailed(true)
    setPhase('desktop')
    setExpanded(true)
  }, [])

  const prepare = useCallback(() => {
    // An identical, runtime-rendered poster paints immediately. Initialize
    // WebGL only on entry intent, never on a timer competing with first paint.
    if (!direct) setSceneIntent(true)
  }, [direct])
  const prepareEntry = useCallback(() => {
    warmDesktop()
    prepare()
  }, [prepare])

  const enter = useCallback(() => {
    warmDesktop()
    setDiscovery(null)
    if (direct) {
      setPhase('desktop')
      setExpanded(true)
    } else {
      setSceneIntent(true)
      setPhase('entering')
    }
  }, [direct])
  const skip = useCallback(() => {
    warmDesktop()
    setDiscovery(null)
    setBypassed(true)
    setLoadScene(false)
    setExpanded(true)
    setPhase('desktop')
  }, [])

  useEffect(() => {
    // Pending means eligible, but not yet GPU-tested. Never request renderer
    // chunks or models until the intent-time capability check succeeds.
    if (sceneIntent && decision === '3d' && !direct && phase !== 'desktop') setLoadScene(true)
  }, [sceneIntent, decision, direct, phase])

  useEffect(() => {
    if (phase !== 'entering' || decision !== 'poster') return
    // Enter can arrive before the probe resolves. Unsupported devices should
    // open their DOM desktop immediately, not wait for the 14s network escape.
    setExpanded(true)
    setPhase('desktop')
  }, [phase, decision])

  const closeGuide = useCallback(() => {
    setDiscovery(null)
    requestAnimationFrame(() => guideButton.current?.focus())
  }, [])
  useEffect(() => {
    if (!discovery) return
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); closeGuide() }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [discovery, closeGuide])

  useEffect(() => {
    if (phase !== 'office' || contactOpen) return
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.defaultPrevented || event.repeat || event.isComposing ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target
      if (!(target instanceof Element)) return
      // The skip link focuses <main>; manual exploration focuses the room.
      // Both are valid entry surfaces, unlike controls with their own Enter action.
      if (target.closest('a, button, input, textarea, select, summary, [contenteditable]:not([contenteditable="false"]), [role="button"], [role="link"], [role="textbox"], [role="menu"], [role="dialog"], dialog')) return
      if (target !== document.body && target !== document.documentElement &&
        target.id !== 'main' && !target.closest('.studio')) return
      event.preventDefault()
      enter()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [phase, enter, contactOpen])

  useEffect(() => {
    if (phase !== 'entering') return
    // A failed network/unsupported GPU must never strand a visitor at a loader.
    const timeout = window.setTimeout(skip, 14000)
    return () => window.clearTimeout(timeout)
  }, [phase, skip])

  function returnToOffice() {
    if (initialDesktop) {
      router.push('/')
      return
    }
    setExpanded(false)
    setInitialApp(undefined)
    if (bypassed) {
      setBypassed(false)
      setReady(false)
    }
    setPhase('office')
    requestAnimationFrame(() => enterButton.current?.focus())
  }

  return (
    <div className="studio" data-phase={phase} data-ready={ready}
      data-camera-mode={cameraMode} data-motion-paused={motionPaused}
      data-discovery={discovery ?? 'none'}
      onPointerMove={phase === 'office' && !contactOpen ? prepare : undefined}>
      <h1 className="sr-only">Hari K — Software Developer &amp; AI Engineer</h1>
      {!initialDesktop && (
        <div
          className={`studio-room ${phase === 'desktop' && expanded ? 'studio-room-hidden' : ''}`}
          role="group"
          aria-label="Office preview"
          aria-describedby={cameraMode === 'manual' ? 'studio-camera-help' : undefined}
          tabIndex={phase === 'office' && cameraMode === 'manual' && !direct ? 0 : -1}
        >
          {/* This Blender-authored room, captured by the runtime renderer. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className={`studio-poster ${ready && !direct ? 'studio-poster-loaded' : ''}`}
            src="/posters/office-v6.webp"
            srcSet="/posters/office-small-v6.webp 800w, /posters/office-v6.webp 1600w"
            sizes="(max-width: 767px) 235vw, 100vw"
            alt="A daylit studio corner with a MacBook, open oak archive shelves, a Discover–Build–Refine process board, a woven rug, and detailed desk tools"
            width="1600"
            height="1000"
            fetchPriority="high"
          />
          {loadScene && !direct && (
            <div className={`studio-canvas ${ready ? 'studio-canvas-ready' : ''}`}>
              <ErrorBoundary fallback={null} onError={onError}>
                <OfficeScene
                  phase={phase}
                  cameraMode={cameraMode}
                  motionPaused={motionPaused || contactOpen}
                  discovery={discovery}
                  markers={markers}
                  screen={display}
                  onReady={onReady}
                  onEntered={onEntered}
                  onError={onError}
                  onEnter={enter}
                />
              </ErrorBoundary>
            </div>
          )}
          {!ready && !initialDesktop && phase === 'office' && (
            <button
              className="studio-poster-enter"
              style={{
                position: 'absolute',
                left: '43%',
                top: '38%',
                width: '20%',
                height: '20%',
                zIndex: 1,
                background: 'transparent',
              }}
              tabIndex={-1}
              aria-label="Enter workspace using the MacBook"
              onPointerEnter={prepareEntry}
              onFocus={prepareEntry}
              onClick={enter}
            />
          )}
        </div>
      )}

      <div
        className="studio-intro"
        inert={phase !== 'office'}
        aria-hidden={phase !== 'office'}
      >
        <header className="studio-header">
          <div className="studio-identity">
          <Link href="/" className="studio-wordmark">
            <span>
              h<span className="studio-wordmark-dot">.</span>
            </span>
            <div>
              Hari K<span>Software Developer &amp; AI Engineer</span>
            </div>
          </Link>
          <StudioClock />
          {(!direct || sceneIntent) && <div className="studio-camera-controls" role={direct ? undefined : 'group'} aria-label={direct ? undefined : 'Camera controls'}>
            {direct ? <span className="studio-camera-fallback">Desktop ready · no 3D needed</span> : <>
            <button aria-label="Automatic camera" aria-pressed={cameraMode === 'automatic'}
              onClick={() => { setCameraMode('automatic'); prepare() }}>
              <Video size={14} /><span>Automatic</span>
            </button>
            <button aria-label="Explore — manual camera" aria-pressed={cameraMode === 'manual'}
              onClick={() => { setCameraMode('manual'); prepare() }}>
              <MousePointer2 size={14} /><span>Explore</span>
            </button>
            <button aria-label={motionPaused ? 'Resume motion' : 'Pause motion'} aria-pressed={motionPaused}
              onClick={() => { setMotionPaused(!motionPaused); prepare() }}>
              {motionPaused ? <Play size={13} /> : <Pause size={13} />}
            </button>
            </>}
          </div>}
          <p id="studio-camera-help" className="studio-camera-help">
            {direct ? 'A little space of my own.' : cameraMode === 'manual'
              ? 'Drag to look around · arrows to adjust · Home to reset'
              : 'Take a look around. The MacBook is yours to explore.'}
          </p>
          <button ref={guideButton} className="studio-guide-trigger" aria-expanded={discovery !== null}
            aria-controls="studio-desk-guide" onClick={() => {
              if (discovery) closeGuide()
              else { setDiscovery('macbook'); prepare() }
            }}><Plus size={13} /> Explore the desk</button>
          </div>
          <nav aria-label="Studio navigation">
            <Link href="/work">
              Selected work <ArrowRight size={14} />
            </Link>
            <button onPointerEnter={warmDesktop} onFocus={warmDesktop} onClick={skip}>
              Open desktop <ArrowDownLeft size={14} />
            </button>
          </nav>
        </header>
        {discovery && <div id="studio-desk-guide">
          <DeskGuide selected={discovery} onSelect={setDiscovery} onClose={closeGuide}
            onOpenApp={(app) => { setInitialApp(app); enter() }} />
        </div>}
        <div ref={markers} className="desk-markers" hidden={!discovery || !ready || direct}>
          {deskStops.map((stop) => <button key={stop.id} data-stop={stop.id}
            className="desk-marker" aria-label={`Discover ${stop.label}`}
            aria-pressed={discovery === stop.id} onClick={() => setDiscovery(stop.id)}>
            <Plus size={13} /><span>{stop.label}</span>
          </button>)}
        </div>
        <div className="studio-entry">
          <button
            ref={enterButton}
            className="studio-enter"
            onPointerEnter={prepareEntry}
            onFocus={prepareEntry}
            onClick={enter}
          >
            Enter my workspace <ArrowRight size={18} />
          </button>
          <span>
            {direct ? (
              'A quieter experience, made for your device.'
            ) : (
              <>
                Or press <kbd>enter ↵</kbd> to take a seat
              </>
            )}
          </span>
        </div>
        <footer className="studio-footer">
          <span>Built with curiosity. Based in India.</span>
          <Link href="/contact" prefetch={false} onPointerEnter={warmContact} onFocus={warmContact}
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              setDiscovery(null)
              setContactOpen(true)
            }}>
            Have something in mind? Let’s talk <ArrowRight size={13} />
          </Link>
        </footer>
      </div>

      {contactOpen && <StudioContactDialog onClose={() => setContactOpen(false)} />}

      {phase === 'entering' && (
        <div className="studio-boot" role="status">
          <div className="studio-boot-console">
            <span>hari@workspace ~</span>
            <code>$ open workspace</code>
            <p>{ready ? '[✓] Studio ready' : '[…] Loading studio'}</p>
            <p>[✓] {projectCount} projects indexed</p>
          </div>
          <button onClick={skip}>Skip to desktop</button>
        </div>
      )}

      <div
        ref={display}
        className={`studio-display ${phase === 'desktop' ? 'studio-display-visible' : ''} ${expanded || direct ? 'studio-display-expanded' : ''}`}
        inert={phase !== 'desktop'}
        aria-hidden={phase !== 'desktop'}
      >
        {phase === 'desktop' && (
          <ErrorBoundary fallback={<DesktopLoadState failed />}>
            <MacDesktop
              initialApp={initialApp}
              onReturn={returnToOffice}
              expanded={expanded || direct}
              canFit={!direct}
              onToggleExpand={() => setExpanded(!expanded)}
            />
          </ErrorBoundary>
        )}
      </div>

      {phase === 'desktop' && !expanded && !direct && (
        <div className="studio-screen-controls">
          <button onClick={returnToOffice}>
            <RotateCcw size={14} /> Back to the room
          </button>
          <span>
            <Command size={12} /> K to find anything
          </span>
          <button onClick={() => setExpanded(true)}>
            <Maximize2 size={14} /> Expand desktop
          </button>
        </div>
      )}
      {phase === 'desktop' && expanded && !direct && (
        <button
          className="studio-restore"
          onClick={() => setExpanded(false)}
          aria-label="Return desktop to the MacBook"
        >
          <Minimize2 size={15} />
        </button>
      )}
    </div>
  )
}
