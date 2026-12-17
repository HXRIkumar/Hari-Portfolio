'use client'

import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { waapi } from 'animejs'
import {
  BatteryFull,
  Command,
  Check,
  Home,
  LayoutGrid,
  Maximize2,
  Minus,
  Moon,
  PanelLeft,
  Search,
  SlidersHorizontal,
  Sun,
  Wifi,
  X,
} from 'lucide-react'
import { projects } from '@/content/projects'
import { DesktopApp } from './DesktopApps'
import { AppIcon } from './AppIcon'
import {
  apps,
  dockApps,
  desktopReducer,
  DEFAULT_FINDER_PREFERENCES,
  windowTitle,
  type AppId,
  type WindowId,
  type FinderPreferences,
} from './desktop-model'
import {
  DEFAULT_PREFERENCES,
  readDesktopPreferences,
  saveDesktopPreferences,
  type DesktopPreferences,
} from './desktop-preferences'
import './desktop.css'

function returnFocus(target: HTMLElement | null, fallback: HTMLElement | null = null) {
  requestAnimationFrame(() => {
    const element = target?.isConnected ? target : fallback
    if (element?.isConnected) element.focus({ preventScroll: true })
  })
}

function WindowFrame({
  id,
  active,
  minimized,
  order,
  onFocus,
  onClose,
  onMinimize,
  open,
  children,
}: {
  id: WindowId
  active: boolean
  minimized: boolean
  order: number
  onFocus: () => void
  onClose: () => void
  onMinimize: () => void
  open: (id: WindowId) => void
  children: ReactNode
}) {
  const [maximized, setMaximized] = useState(false)
  const [sidebar, setSidebar] = useState(true)
  const position = useRef({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null,
  )
  const root = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLButtonElement>(null)
  const name = windowTitle(id)
  const simple =
    id === 'terminal' ||
    id === 'credits' ||
    id === 'contact' ||
    id === 'settings' ||
    id === 'notes' ||
    id === 'start'

  useEffect(() => {
    title.current?.focus({ preventScroll: true })
    if (!frame.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = waapi.animate(frame.current, {
      opacity: [0, 1],
      scale: [0.97, 1],
      y: [14, 0],
      duration: 330,
      ease: 'outCubic',
    })
    return () => {
      animation.cancel()
    }
  }, [])

  function move(x: number, y: number) {
    const element = root.current
    const parent = element?.parentElement
    if (!element || !parent) return
    const roomX = Math.max(0, (parent.clientWidth - element.offsetWidth) / 2 + 30)
    const roomY = Math.max(0, (parent.clientHeight - element.offsetHeight) / 2 - 15)
    position.current = {
      x: Math.max(-roomX, Math.min(roomX, x)),
      y: Math.max(-roomY, Math.min(roomY, y)),
    }
    element.style.setProperty('--window-x', `${position.current.x}px`)
    element.style.setProperty('--window-y', `${position.current.y}px`)
  }
  function startDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (maximized || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      originX: position.current.x,
      originY: position.current.y,
    }
  }

  return (
    <div
      ref={root}
      className={`mac-window-position ${maximized ? 'is-maximized' : ''} ${active ? 'is-active' : ''} ${simple && id !== 'notes' && id !== 'start' && id !== 'contact' ? 'is-compact' : ''}`}
      style={{ zIndex: order + 10, display: minimized ? 'none' : undefined }}
      data-window={id}
    >
      <div
        ref={frame}
        className={`mac-window ${id === 'terminal' ? 'is-terminal' : ''}`}
        role="dialog"
        aria-label={name}
        onPointerDownCapture={onFocus}
        onFocusCapture={onFocus}
      >
        <header className="mac-window-bar">
          <div className="mac-traffic">
            <button
              className="traffic-close"
              aria-label={`Close ${name}`}
              onClick={onClose}
            >
              <X size={9} />
            </button>
            <button
              className="traffic-minimize"
              aria-label={`Minimize ${name}`}
              onClick={onMinimize}
            >
              <Minus size={9} />
            </button>
            <button
              className="traffic-maximize"
              aria-label={`${maximized ? 'Restore' : 'Maximize'} ${name}`}
              onClick={() => setMaximized(!maximized)}
            >
              <Maximize2 size={8} />
            </button>
          </div>
          {!simple && (
            <button
              className="window-sidebar-toggle"
              aria-label="Toggle sidebar"
              onClick={() => setSidebar(!sidebar)}
            >
              <PanelLeft size={15} />
            </button>
          )}
          <h2>
            <button
              ref={title}
              className="mac-window-title"
              onDoubleClick={() => setMaximized(!maximized)}
              onPointerDown={startDrag}
              onPointerMove={(event) => {
                const d = drag.current
                if (d)
                  move(d.originX + event.clientX - d.x, d.originY + event.clientY - d.y)
              }}
              onPointerUp={() => {
                drag.current = null
              }}
              onPointerCancel={() => {
                drag.current = null
              }}
              onKeyDown={(event) => {
                const direction = {
                  ArrowLeft: [-20, 0],
                  ArrowRight: [20, 0],
                  ArrowUp: [0, -20],
                  ArrowDown: [0, 20],
                }[event.key]
                if (direction && !maximized) {
                  event.preventDefault()
                  move(
                    position.current.x + direction[0],
                    position.current.y + direction[1],
                  )
                }
              }}
              title="Drag to move; arrow keys move this window when focused; double-click to maximize"
            >
              {name}
            </button>
          </h2>
          <span className="mac-window-bar-end">
            {id === 'projects' ? (
              <LayoutGrid size={15} />
            ) : (
              <span className="window-hari-mark">h.</span>
            )}
          </span>
        </header>
        <div className={`mac-window-body ${simple || !sidebar ? 'no-sidebar' : ''}`}>
          {!simple && sidebar && (
            <aside className="mac-sidebar" aria-label={`${name} navigation`}>
              <p>Favorites</p>
              {apps
                .filter((app) =>
                  [
                    'start',
                    'about',
                    'projects',
                    'experience',
                    'resume',
                    'contact',
                  ].includes(app.id),
                )
                .map((app) => (
                  <button
                    key={app.id}
                    aria-current={id === app.id ? 'page' : undefined}
                    onClick={() => open(app.id)}
                  >
                    <AppIcon app={app.id} small />
                    {app.short}
                  </button>
                ))}
              <p className="sidebar-tools-label">Workspace</p>
              <button onClick={() => open('terminal')}>
                <AppIcon app="terminal" small />
                Terminal
              </button>
              <button onClick={() => open('notes')}>
                <AppIcon app="notes" small />
                Field notes
              </button>
              <button onClick={() => open('settings')}>
                <AppIcon app="settings" small />
                Settings
              </button>
              <button onClick={() => open('credits')}>
                <AppIcon app="credits" small />
                This Mac
              </button>
              <div className="sidebar-location">
                <span /> Hari’s MacBook
              </div>
            </aside>
          )}
          <div className="mac-window-scroll" key={id}>
            {children}
          </div>
        </div>
        {id !== 'terminal' && (
          <footer className="mac-window-status">
            <span>
              {id === 'projects' ? `${projects.length} projects` : 'Hari K · Portfolio'}
            </span>
            <span>
              {id.startsWith('project:')
                ? 'Open the full case study for more'
                : 'Made with care, in India'}
            </span>
          </footer>
        )}
      </div>
    </div>
  )
}

function Spotlight({
  open,
  onClose,
}: {
  open: (id: WindowId) => void
  onClose: (restoreFocus?: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const results: { id: WindowId; label: string; detail: string; icon: AppId }[] = [
    ...apps.map((a) => ({ id: a.id, label: a.label, detail: a.description, icon: a.id })),
    ...projects.map((p) => ({
      id: `project:${p.slug}` as WindowId,
      label: p.title,
      detail: p.tagline,
      icon: 'projects' as AppId,
    })),
  ]
    .filter((r) => `${r.label} ${r.detail}`.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 7)
  useEffect(() => {
    input.current?.focus()
  }, [])
  function choose(id: WindowId) {
    onClose(false)
    open(id)
  }
  return (
    <div className="spotlight-scrim">
      <button
        className="spotlight-backdrop"
        onClick={() => onClose()}
        aria-label="Dismiss search"
        tabIndex={-1}
      />
      {/* The dialog handles bubbled keys for its focus trap and search navigation. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={panel}
        className="spotlight"
        role="dialog"
        tabIndex={-1}
        aria-modal="true"
        aria-label="Search the workspace"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation()
            onClose()
          }
          if (e.target === input.current && results.length && e.key === 'ArrowDown') {
            e.preventDefault()
            setSelected((i) => Math.min(results.length - 1, i + 1))
          }
          if (e.target === input.current && results.length && e.key === 'ArrowUp') {
            e.preventDefault()
            setSelected((i) => Math.max(0, i - 1))
          }
          if (e.key === 'Enter' && e.target === input.current && results[selected]) {
            e.preventDefault()
            choose(results[selected].id)
          }
          if (e.key === 'Tab') {
            const items = panel.current?.querySelectorAll<HTMLElement>(
              'input:not(:disabled), button:not(:disabled)',
            )
            if (!items?.length) return
            const index = Array.from(items).findIndex(
              (item) => item === document.activeElement,
            )
            const next =
              index < 0
                ? e.shiftKey
                  ? items.length - 1
                  : 0
                : (index + (e.shiftKey ? -1 : 1) + items.length) % items.length
            e.preventDefault()
            items[next].focus()
          }
        }}
      >
        <div className="spotlight-field">
          <Search size={23} />
          <input
            ref={input}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setSelected(0)
            }}
            placeholder="Search projects, apps, anything…"
            aria-label="Search projects and apps"
          />
          <button onClick={() => onClose()} aria-label="Close search">
            <kbd>esc</kbd>
          </button>
        </div>
        <p className="spotlight-category">
          {query ? 'RESULTS' : 'EXPLORE THE WORKSPACE'}
        </p>
        <div className="spotlight-results">
          {results.map((r, i) => (
            <button
              key={r.id}
              className={selected === i ? 'is-selected' : ''}
              onClick={() => choose(r.id)}
              onFocus={() => setSelected(i)}
              onPointerEnter={() => setSelected(i)}
            >
              <AppIcon app={r.icon} small />
              <span>
                <strong>{r.label}</strong>
                <small>{r.detail}</small>
              </span>
              <span className="spotlight-return">↵</span>
            </button>
          ))}
        </div>
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {results[selected]
            ? `Result ${selected + 1} of ${results.length}: ${results[selected].label}.`
            : 'No matching results.'}
        </p>
        {!results.length && (
          <p className="spotlight-empty">
            No results. Try “projects”, “AI”, or “contact”.
          </p>
        )}
        <footer>
          <span>↑ ↓ to explore</span>
          <span>↵ to open</span>
          <span>esc to close</span>
        </footer>
      </div>
    </div>
  )
}

export function MacDesktop({
  onReturn,
  expanded,
  canFit = true,
  onToggleExpand,
  initialApp,
}: {
  onReturn: () => void
  expanded: boolean
  canFit?: boolean
  onToggleExpand: () => void
  initialApp?: AppId
}) {
  const [windows, dispatch] = useReducer(desktopReducer, [
    { id: initialApp ?? 'start', minimized: false },
  ])
  const [finder, setFinder] = useState<FinderPreferences>(DEFAULT_FINDER_PREFERENCES)
  const updateFinder = useCallback((change: Partial<FinderPreferences>) => {
    setFinder((current) => ({ ...current, ...change }))
  }, [])
  const [search, setSearch] = useState(false)
  const [menu, setMenu] = useState<string | null>(null)
  const [preferences, setPreferences] = useState<DesktopPreferences>(DEFAULT_PREFERENCES)
  const [storageAvailable, setStorageAvailable] = useState(true)
  const [clock, setClock] = useState('')
  const [preferencesReady, setPreferencesReady] = useState(false)
  const [announcement, setAnnouncement] = useState('Welcome to Hari’s workspace')
  const [welcome, setWelcome] = useState(true)
  const desktop = useRef<HTMLDivElement>(null)
  const searchTrigger = useRef<HTMLButtonElement>(null)
  const searchReturnTarget = useRef<HTMLElement | null>(null)
  const menuRoot = useRef<HTMLDivElement>(null)
  const openSearch = useCallback((opener?: HTMLElement) => {
    searchReturnTarget.current =
      opener ??
      (document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null)
    setSearch(true)
  }, [])
  const closeSearch = useCallback((restoreFocus = true) => {
    setSearch(false)
    if (restoreFocus) returnFocus(searchReturnTarget.current, searchTrigger.current)
  }, [])
  const closeMenu = useCallback(() => {
    const trigger = menuRoot.current?.querySelector<HTMLButtonElement>(
      'button[aria-expanded="true"]',
    )
    setMenu(null)
    returnFocus(trigger ?? null)
  }, [])
  const active = windows.filter((w) => !w.minimized).at(-1)?.id
  const night = preferences.appearance === 'dark'
  const brightness = preferences.brightness
  const updatePreferences = useCallback((change: Partial<DesktopPreferences>) => {
    setPreferences((current) => ({ ...current, ...change }))
  }, [])
  const setNight = (value: boolean) =>
    updatePreferences({ appearance: value ? 'dark' : 'light' })
  const setBrightness = (value: number) => updatePreferences({ brightness: value })

  useEffect(() => {
    const saved = readDesktopPreferences()
    setPreferences(saved.preferences)
    setStorageAvailable(saved.storageAvailable)
    setPreferencesReady(true)
  }, [])
  useEffect(() => {
    if (!preferencesReady) return
    setStorageAvailable(saveDesktopPreferences(preferences))
  }, [preferences, preferencesReady])

  const open = useCallback((id: WindowId) => {
    dispatch({ type: 'open', id })
    setAnnouncement(`${windowTitle(id)} opened`)
    setMenu(null)
    requestAnimationFrame(() =>
      desktop.current
        ?.querySelector<HTMLButtonElement>(`[data-window="${id}"] .mac-window-title`)
        ?.focus({ preventScroll: true }),
    )
  }, [])
  useEffect(() => {
    const update = () =>
      setClock(
        new Intl.DateTimeFormat('en', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }).format(new Date()),
      )
    update()
    const timer = window.setInterval(update, 30000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    const timer = window.setTimeout(
      () => setWelcome(false),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1000,
    )
    return () => clearTimeout(timer)
  }, [])
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      // Quick Look owns its native modal keyboard contract; global workspace
      // shortcuts must not open a second overlay behind it.
      if (event.target instanceof Element && event.target.closest('dialog[open]')) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (search) closeSearch()
        else openSearch()
        setMenu(null)
      }
      if (event.key === 'Escape') {
        closeMenu()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [closeMenu, closeSearch, openSearch, search])
  useEffect(() => {
    if (!menu) return
    const close = (e: PointerEvent) => {
      if (e.target instanceof Node && !menuRoot.current?.contains(e.target)) setMenu(null)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [menu])

  function closeWindow(id: WindowId, minimize = false) {
    dispatch({ type: minimize ? 'minimize' : 'close', id })
    setAnnouncement(`${windowTitle(id)} ${minimize ? 'minimized to dock' : 'closed'}`)
    requestAnimationFrame(() => {
      const target =
        desktop.current?.querySelector<HTMLButtonElement>(
          `[data-dock="${id.startsWith('project:') ? 'projects' : id}"]`,
        ) ?? desktop.current?.querySelector<HTMLButtonElement>('[data-dock="projects"]')
      target?.focus()
    })
  }
  function menuButton(label: string, children: ReactNode, accessibleLabel?: string) {
    return (
      <div className="mac-menu-group">
        <button
          className={menu === label ? 'is-open' : ''}
          aria-label={accessibleLabel}
          aria-expanded={menu === label}
          aria-haspopup="menu"
          onClick={() => setMenu(menu === label ? null : label)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              const trigger = event.currentTarget
              setMenu(label)
              requestAnimationFrame(() => {
                const items = trigger.parentElement?.querySelectorAll<HTMLButtonElement>(
                  '[role^="menuitem"]:not(:disabled)',
                )
                if (items?.length)
                  items[event.key === 'ArrowUp' ? items.length - 1 : 0].focus()
              })
            }
          }}
        >
          {children}
        </button>
        {menu === label && (
          // Menu items expose native buttons, with the standard arrow-key path.
          <div
            className="mac-menu-popover"
            role="menu"
            aria-label={accessibleLabel ?? label}
            tabIndex={-1}
            onKeyDown={(event) => {
              const items = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>(
                  '[role^="menuitem"]:not(:disabled)',
                ),
              )
              const index = items.findIndex((item) => item === document.activeElement)
              let next = index
              if (event.key === 'ArrowDown') next = (index + 1) % items.length
              else if (event.key === 'ArrowUp')
                next = (index - 1 + items.length) % items.length
              else if (event.key === 'Home') next = 0
              else if (event.key === 'End') next = items.length - 1
              else return
              event.preventDefault()
              items[next]?.focus()
            }}
          >
            {label === 'Workspace' && (
              <>
                <button role="menuitem" onClick={() => open('start')}>
                  Start here
                </button>
                <button role="menuitem" onClick={() => open('about')}>
                  About this workspace
                </button>
                <button role="menuitem" onClick={() => open('credits')}>
                  This Mac
                </button>
                <button role="menuitem" onClick={() => open('settings')}>
                  System Settings…
                </button>
                <hr />
                <button role="menuitem" onClick={onReturn}>
                  Back to the room <Home size={13} />
                </button>
              </>
            )}
            {label === 'File' && (
              <>
                <button role="menuitem" onClick={() => open('projects')}>
                  Open Projects
                </button>
                <button role="menuitem" onClick={() => open('terminal')}>
                  New Terminal
                </button>
                <button role="menuitem" onClick={() => open('notes')}>
                  Open Field notes
                </button>
                <button role="menuitem" onClick={() => open('contact')}>
                  New conversation
                </button>
                <button role="menuitem" onClick={() => open('start')}>
                  Open Start here
                </button>
                <hr />
                <button
                  role="menuitem"
                  disabled={!active}
                  onClick={() => {
                    if (active) closeWindow(active)
                    setMenu(null)
                  }}
                >
                  Close window
                </button>
              </>
            )}
            {label === 'View' && (
              <>
                {active === 'projects' && (
                  <>
                    {(['gallery', 'list'] as const).map((view) => (
                      <button
                        key={view}
                        role="menuitemradio"
                        aria-checked={finder.view === view}
                        onClick={() => {
                          updateFinder({ view })
                          closeMenu()
                        }}
                      >
                        {view === 'gallery' ? 'As gallery' : 'As list'}{' '}
                        {finder.view === view && <Check size={13} />}
                      </button>
                    ))}
                    <hr />
                  </>
                )}
                <button
                  role="menuitem"
                  onClick={() => {
                    dispatch({ type: 'show-desktop' })
                    closeMenu()
                  }}
                >
                  Show desktop
                </button>
                {canFit && (
                  <button
                    role="menuitem"
                    onClick={() => {
                      onToggleExpand()
                      closeMenu()
                    }}
                  >
                    {expanded ? 'Fit to MacBook' : 'Expand desktop'}
                  </button>
                )}
                <hr />
                <button role="menuitem" onClick={() => open('settings')}>
                  Change wallpaper…
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    setNight(!night)
                    closeMenu()
                  }}
                >
                  {night ? 'Light appearance' : 'Dark appearance'}{' '}
                  {night ? <Sun size={14} /> : <Moon size={14} />}
                </button>
              </>
            )}
            {label === 'Go' &&
              apps.map((app) => (
                <button role="menuitem" key={app.id} onClick={() => open(app.id)}>
                  {app.label}
                </button>
              ))}
            {label === 'Window' && (
              <>
                <button
                  role="menuitem"
                  disabled={!active}
                  onClick={() => {
                    if (active) closeWindow(active, true)
                    setMenu(null)
                  }}
                >
                  Minimize window
                </button>
                <button
                  role="menuitem"
                  disabled={!windows.some((window) => window.minimized)}
                  onClick={() => {
                    dispatch({ type: 'restore-all' })
                    closeMenu()
                  }}
                >
                  Bring all to front
                </button>
                {windows.length > 0 && <hr />}
                {windows.map((window) => (
                  <button
                    key={window.id}
                    role="menuitemradio"
                    aria-checked={active === window.id}
                    onClick={() => open(window.id)}
                  >
                    {windowTitle(window.id)}{' '}
                    {window.minimized ? (
                      <Minus size={13} />
                    ) : active === window.id ? (
                      <Check size={13} />
                    ) : null}
                  </button>
                ))}
              </>
            )}
            {label === 'Finder' && (
              <>
                <button role="menuitem" onClick={() => open('projects')}>
                  Browse projects
                </button>
                <button
                  role="menuitem"
                  onClick={() => {
                    openSearch()
                    setMenu(null)
                  }}
                >
                  Find in workspace <kbd>⌘ K</kbd>
                </button>
                <hr />
                <button role="menuitem" onClick={() => open('start')}>
                  Start here
                </button>
              </>
            )}
            {label === 'Help' && (
              <>
                <button
                  role="menuitem"
                  onClick={() => {
                    openSearch()
                    setMenu(null)
                  }}
                >
                  Search workspace <kbd>⌘ K</kbd>
                </button>
                <button role="menuitem" onClick={() => open('terminal')}>
                  Explore with Terminal
                </button>
                <button role="menuitem" onClick={() => open('credits')}>
                  About this project
                </button>
              </>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      ref={desktop}
      className={`mac-desktop ${night ? 'mac-night' : ''}`}
      data-wallpaper={preferences.wallpaper}
      data-reduced-transparency={preferences.reducedTransparency}
      style={
        {
          '--desktop-brightness': brightness / 100,
          '--dock-size': `${preferences.dockSize}px`,
        } as CSSProperties
      }
    >
      <div className="mac-wallpaper" aria-hidden="true">
        <div className="wallpaper-ribbon ribbon-one" />
        <div className="wallpaper-ribbon ribbon-two" />
        <div className="wallpaper-ribbon ribbon-three" />
        <div className="wallpaper-grain" />
      </div>
      <div className="desktop-interactive" inert={search}>
        <div ref={menuRoot} className="mac-menu-bar">
          <nav className="mac-menu-left" aria-label="Desktop menu">
            {menuButton(
              'Workspace',
              <span className="menubar-mark">h.</span>,
              'Workspace menu',
            )}
            {active === 'projects' || !active ? (
              menuButton('Finder', <strong>Finder</strong>, 'Finder menu')
            ) : (
              <strong>
                {active
                  ? active.startsWith('project:')
                    ? 'Preview'
                    : windowTitle(active)
                  : 'Finder'}
              </strong>
            )}
            {['File', 'View', 'Go', 'Window', 'Help'].map((label) => (
              <div key={label}>{menuButton(label, label)}</div>
            ))}
          </nav>
          <div className="mac-menu-right">
            <span className="menu-status-icon" title="A workspace on the web">
              <Wifi size={15} />
              <BatteryFull size={19} />
            </span>
            <button
              ref={searchTrigger}
              onClick={(event) => openSearch(event.currentTarget)}
              aria-label="Search workspace"
              title="Search (⌘ K)"
            >
              <Search size={15} />
            </button>
            <div className="mac-menu-group">
              <button
                onClick={() => setMenu(menu === 'Controls' ? null : 'Controls')}
                aria-label="Control Center"
                aria-expanded={menu === 'Controls'}
              >
                <SlidersHorizontal size={16} />
              </button>
              {menu === 'Controls' && (
                <div className="control-center">
                  <h3>Control Center</h3>
                  <div className="appearance-switch">
                    <button aria-pressed={!night} onClick={() => setNight(false)}>
                      <Sun size={19} />
                      <span>Light</span>
                    </button>
                    <button aria-pressed={night} onClick={() => setNight(true)}>
                      <Moon size={19} />
                      <span>Dark</span>
                    </button>
                  </div>
                  <label htmlFor="desktop-brightness">Display brightness</label>
                  <div className="brightness-range">
                    <Sun size={14} />
                    <input
                      id="desktop-brightness"
                      type="range"
                      min="65"
                      max="100"
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                    />
                  </div>
                  <button className="mac-secondary" onClick={() => open('settings')}>
                    <SlidersHorizontal size={14} /> Open Settings
                  </button>
                  <button
                    className="mac-secondary"
                    onClick={() => {
                      dispatch({ type: 'show-desktop' })
                      closeMenu()
                    }}
                  >
                    <LayoutGrid size={14} /> Show desktop
                  </button>
                </div>
              )}
            </div>
            <time className="mac-clock">{clock}</time>
          </div>
        </div>
        <div className="desktop-space">
          <div className="desktop-personal">
            <span>Hari’s workspace</span>
            <p>
              A collection of things
              <br />I care about building.
            </p>
          </div>
          <div className="desktop-files">
            {(['projects', 'resume', 'contact'] as const).map((app) => (
              <button key={app} onClick={() => open(app)}>
                <AppIcon app={app} />
                <span>
                  {app === 'projects'
                    ? 'My projects'
                    : app === 'resume'
                      ? 'Résumé'
                      : 'Say hello'}
                </span>
              </button>
            ))}
          </div>
          <div className="mac-windows">
            {windows.map((window, i) => (
              <WindowFrame
                key={window.id}
                id={window.id}
                active={window.id === active}
                minimized={window.minimized}
                order={i}
                onFocus={() => dispatch({ type: 'focus', id: window.id })}
                onClose={() => closeWindow(window.id)}
                onMinimize={() => closeWindow(window.id, true)}
                open={open}
              >
                <DesktopApp
                  id={window.id}
                  open={open}
                  preferences={preferences}
                  updatePreferences={updatePreferences}
                  storageAvailable={storageAvailable}
                  finder={finder}
                  updateFinder={updateFinder}
                />
              </WindowFrame>
            ))}
          </div>
        </div>
        <nav className="mac-dock" aria-label="Application dock">
          {dockApps.map((appId) => {
            const app = apps.find((item) => item.id === appId)!
            return (
              <button
                key={app.id}
                data-dock={app.id}
                onClick={() => open(app.id)}
                aria-label={`Open ${app.label}`}
                className={active === app.id ? 'is-active' : ''}
              >
                <span className="dock-tooltip">{app.label}</span>
                <AppIcon app={app.id} />
                <span
                  className={`dock-running ${windows.some((w) => w.id === app.id) ? 'is-running' : ''}`}
                />
              </button>
            )
          })}
        </nav>
        <div className="desktop-shortcut">
          <Command size={11} />
          <span>K to find anything</span>
        </div>
      </div>
      {search && <Spotlight open={open} onClose={closeSearch} />}
      {welcome && (
        <div className="desktop-welcome" aria-hidden="true">
          <span>hello.</span>
        </div>
      )}
      <div className="desktop-dimmer" aria-hidden="true" />
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </div>
  )
}
