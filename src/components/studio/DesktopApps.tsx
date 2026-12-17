'use client'

import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  ArrowRight,
  Check,
  ChevronLeft,
  Code2,
  Globe,
  ExternalLink,
} from 'lucide-react'
import { profile } from '@/content/profile'
import { projects, getProject } from '@/content/projects'
import { ProjectGallery } from '@/components/sections/ProjectGallery'
import { apps, type AppId, type WindowId } from './desktop-model'
import { AppIcon } from './AppIcon'
import type { SettingsAppProps } from './SettingsApp'
import { StartHereApp } from './StartHereApp'
import { ProjectFinder, type ProjectFinderProps } from './ProjectFinder'

const ContactExperience = dynamic(
  () =>
    import('@/components/contact/ContactExperience').then(
      (module) => module.ContactExperience,
    ),
  {
    loading: () => (
      <p className="mac-empty" role="status">
        Opening a conversation…
      </p>
    ),
  },
)

const SettingsApp = dynamic(() => import('./SettingsApp'))
const FieldNotesApp = dynamic(() => import('./FieldNotesApp'), {
  loading: () => (
    <p className="mac-empty" role="status">
      Opening field notes…
    </p>
  ),
})

type OpenWindow = (id: WindowId) => void

function ProjectImage({
  src,
  alt,
  className = '',
}: {
  src: string
  alt: string
  className?: string
}) {
  // Local proof images are already optimized. Native images avoid first-open
  // on-demand transforms inside a window and preserve the exact screenshot.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} loading="lazy" decoding="async" />
}

function About({ open }: { open: OpenWindow }) {
  return (
    <div className="about-app">
      <div className="about-intro">
        <span className="about-greeting">
          Hello, I’m Hari<span>.</span>
        </span>
        <p className="about-role">Software Developer &amp; AI Engineer</p>
        <p className="about-statement">
          From a good question
          <br />
          to a working product.
        </p>
        <p className="app-body-copy">
          I turn requirements into useful software—full-stack products, AI systems, and
          the integrations that make everything work together.
        </p>
        <div className="about-actions">
          <button className="mac-primary" onClick={() => open('projects')}>
            Explore my work <ArrowRight size={15} />
          </button>
          <button className="mac-text-button" onClick={() => open('contact')}>
            Let’s talk <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="about-availability">
          <span /> Available for scoped freelance projects
        </div>
      </div>
      <div className="about-preview">
        <div className="about-preview-stack">
          <ProjectImage src={projects[0].cover.src} alt={projects[0].cover.alt} />
          <ProjectImage
            src={
              projects.find((p) => p.slug === 'retailiq')?.cover.src ??
              projects[1].cover.src
            }
            alt="RetailIQ customer intelligence dashboard"
          />
        </div>
        <span>A few things I’ve been building</span>
        <button onClick={() => open('projects')}>
          {projects.length} projects to explore <ArrowRight size={14} />
        </button>
      </div>
    </div>
  )
}

function ProjectDetail({ slug, open }: { slug: string; open: OpenWindow }) {
  const project = getProject(slug)
  if (!project) return <p>Project not found.</p>
  return (
    <article className="project-detail-app">
      <button className="mac-back" onClick={() => open('projects')}>
        <ChevronLeft size={14} /> All projects
      </button>
      <div className="project-detail-head">
        <span className="app-eyebrow">
          {project.status} · {project.year}
        </span>
        <h3>{project.title}</h3>
        <p>{project.summary}</p>
        <div className="project-detail-actions">
          {project.primaryAction && (
            <a
              className="mac-primary"
              href={project.primaryAction.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {project.primaryAction.label}
              <ArrowUpRight size={14} />
            </a>
          )}
          <Link className="mac-secondary" href={`/work/${project.slug}`} target="_blank">
            Full case study <ExternalLink size={13} />
          </Link>
        </div>
      </div>
      <div className="project-detail-cover">
        <ProjectImage src={project.cover.src} alt={project.cover.alt} />
      </div>
      <div className="project-detail-columns">
        <section>
          <h4>The problem</h4>
          <p>{project.problem}</p>
        </section>
        <section>
          <h4>My approach</h4>
          <p>{project.solution}</p>
        </section>
      </div>
      {project.proof && (
        <section className="project-evidence">
          <h4>See the proof</h4>
          <ul>
            {project.proof.map((item) => (
              <li key={item}>
                <Check size={14} />
                {item}
              </li>
            ))}
          </ul>
        </section>
      )}
      {project.gallery.length > 0 && (
        <section className="studio-gallery">
          <h4>A closer look</h4>
          <ProjectGallery images={project.gallery} />
        </section>
      )}
      <div className="project-technologies">
        {project.stack.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
      {project.limitations && (
        <details className="project-limits">
          <summary>Scope &amp; current limits</summary>
          {project.limitations.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </details>
      )}
      <div className="project-source-links">
        {project.links.map((link) => (
          <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
            {link.label}
            <ArrowUpRight size={13} />
          </a>
        ))}
      </div>
    </article>
  )
}

function Experience() {
  const steps = [
    [
      'Understand the problem',
      'Stakeholder discovery, requirements, and a clear picture of what the product needs to do.',
    ],
    [
      'Design the system',
      'Choose the stack, shape the data model, and make the contracts between systems explicit.',
    ],
    [
      'Build and connect',
      'Frontend, APIs, data, AI, and integrations—carried through as one working product.',
    ],
    [
      'Verify and hand over',
      'Test real user flows, examine failure paths, deploy, and leave clear documentation.',
    ],
  ]
  return (
    <div className="experience-app">
      <header className="app-section-heading">
        <p className="app-eyebrow">HOW I WORK</p>
        <h3>Ownership, all the way through.</h3>
        <p>
          My experience spans end-to-end product delivery across three organisations, from
          discovery to implementation, testing, and handover.
        </p>
      </header>
      <div className="experience-timeline">
        {steps.map(([title, body], i) => (
          <section key={title}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            <div>
              <h4>{title}</h4>
              <p>{body}</p>
            </div>
          </section>
        ))}
      </div>
      <div className="experience-note">
        <Code2 size={20} />
        <div>
          <h4>The stack follows the problem.</h4>
          <p>
            Real-time products, grounded AI, reliable backends, and practical business
            integrations.
          </p>
        </div>
      </div>
      <div className="project-technologies">
        {profile.selectedTech.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
    </div>
  )
}

function Resume({ open }: { open: OpenWindow }) {
  return (
    <div className="resume-app">
      <div className="resume-paper">
        <header>
          <span className="app-eyebrow">PUBLIC PROFILE</span>
          <h3>Hari K</h3>
          <p>Software Developer &amp; AI Engineer</p>
          <span>India · {profile.social.email}</span>
        </header>
        <section>
          <h4>Profile</h4>
          <p>{profile.shortBio}</p>
        </section>
        <section>
          <h4>Focus</h4>
          <ul>
            {profile.currentFocus.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
        <section>
          <h4>Selected work</h4>
          {projects
            .filter((p) => p.featured)
            .slice(0, 4)
            .map((p) => (
              <button
                className="resume-project"
                key={p.slug}
                onClick={() => open(`project:${p.slug}`)}
              >
                <strong>
                  {p.title.split(' — ')[0]} <ArrowUpRight size={13} />
                </strong>
                <span>{p.tagline}</span>
              </button>
            ))}
        </section>
        <section>
          <h4>Technologies</h4>
          <p>{profile.selectedTech.join(' · ')}</p>
        </section>
      </div>
      <div className="resume-footer">
        <p>For my latest résumé and availability, get in touch.</p>
        <a
          className="mac-primary"
          href={`mailto:${profile.social.email}?subject=Résumé%20request`}
        >
          <ArrowDownToLine size={15} /> Request résumé
        </a>
      </div>
    </div>
  )
}

function TerminalApp({ open }: { open: OpenWindow }) {
  const [command, setCommand] = useState('')
  const [lines, setLines] = useState<{ command: string; answer: string }[]>([])
  const field = useRef<HTMLInputElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const history = useRef<string[]>([])
  const historyIndex = useRef(0)
  useEffect(() => {
    if (lines.length) form.current?.scrollIntoView({ block: 'nearest' })
  }, [lines])
  function run(value: string) {
    const input = value.trim().toLowerCase()
    if (!input) return
    history.current.push(value.trim())
    historyIndex.current = history.current.length
    let answer = ''
    if (input === 'clear') {
      setLines([])
      setCommand('')
      return
    }
    if (input === 'help')
      answer =
        'whoami · ls · projects · contact · notes · settings · open <app> · date · pwd · clear\n↑ ↓ command history · Tab to complete · Ctrl L to clear\nThis is a portfolio terminal, not a system shell.'
    else if (input === 'whoami')
      answer = `${profile.name}\n${profile.roles[0]}\n${profile.tagline}`
    else if (input === 'date') answer = new Date().toLocaleString()
    else if (input === 'pwd') answer = '/Users/hari/workspace'
    else if (input === 'ls')
      answer = apps.map((a) => (a.id === 'credits' ? 'this-mac' : a.id)).join('   ')
    else if (input === 'projects') {
      answer = projects.map((p) => `${p.title.split(' — ')[0]} — ${p.status}`).join('\n')
      open('projects')
    } else if (input === 'contact') {
      answer = profile.social.email
      open('contact')
    } else if (input === 'notes' || input === 'field notes') {
      open('notes')
      answer = 'Opening field notes…'
    } else if (input === 'settings') {
      open(input)
      answer = `Opening ${input}…`
    } else if (input.startsWith('open ')) {
      const id = input.slice(5) === 'this-mac' ? 'credits' : input.slice(5)
      if (apps.some((a) => a.id === id)) {
        open(id as AppId)
        answer = `Opening ${id}…`
      } else answer = `No app named “${id}”. Type ls to see the apps.`
    } else answer = `Command not found: ${value}. Type help to explore.`
    setLines((previous) => [...previous, { command: value, answer }])
    setCommand('')
  }
  return (
    <div className="terminal-app">
      <p>
        Hari’s workspace <span>— zsh</span>
      </p>
      <p>
        Welcome. Type <button onClick={() => run('help')}>help</button> to look around.
      </p>
      <div role="log" aria-label="Terminal output">
        {lines.map((line, i) => (
          <div key={i}>
            <p>
              <span>hari@workspace ~ %</span> {line.command}
            </p>
            <pre>{line.answer}</pre>
          </div>
        ))}
      </div>
      <form
        ref={form}
        onSubmit={(e) => {
          e.preventDefault()
          run(command)
        }}
      >
        <label htmlFor="studio-command">hari@workspace ~ %</label>
        <input
          id="studio-command"
          ref={field}
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault()
              historyIndex.current = Math.max(
                0,
                Math.min(
                  history.current.length,
                  historyIndex.current + (event.key === 'ArrowUp' ? -1 : 1),
                ),
              )
              setCommand(history.current[historyIndex.current] ?? '')
            } else if (event.key === 'Tab' && command.trim()) {
              const options = [
                'help',
                'whoami',
                'ls',
                'projects',
                'contact',
                'settings',
                'notes',
                'date',
                'pwd',
                'clear',
                ...apps.map(
                  (app) => `open ${app.id === 'credits' ? 'this-mac' : app.id}`,
                ),
              ]
              const matches = options.filter((option) =>
                option.startsWith(command.toLowerCase()),
              )
              if (matches.length === 1) {
                event.preventDefault()
                setCommand(matches[0])
              }
            } else if (event.ctrlKey && event.key === 'l') {
              event.preventDefault()
              setLines([])
            }
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Terminal command"
        />
        <button type="submit" aria-label="Run command">
          <ArrowRight size={16} />
        </button>
      </form>
    </div>
  )
}

function Credits() {
  return (
    <div className="credits-app">
      <AppIcon app="credits" />
      <p className="app-eyebrow">HARI’S PERSONAL WORKSPACE</p>
      <h3>A little world of my own.</h3>
      <p>
        A place for the things I build, the problems I care about, and the ideas I’m still
        figuring out. Take a look around. Every window has something to explore.
      </p>
      <dl>
        <div>
          <dt>Workspace</dt>
          <dd>Hari’s MacBook</dd>
        </div>
        <div>
          <dt>Home</dt>
          <dd>India</dd>
        </div>
        <div>
          <dt>Built around</dt>
          <dd>Software, AI, and a healthy curiosity</dd>
        </div>
        <div>
          <dt>Inside</dt>
          <dd>{projects.length} projects, and more in progress</dd>
        </div>
        <div>
          <dt>Quick tip</dt>
          <dd>Press ⌘ K to find anything</dd>
        </div>
      </dl>
      <div className="project-source-links">
        <a href={profile.social.github} target="_blank" rel="noopener noreferrer">
          Find me on GitHub <ArrowUpRight size={13} />
        </a>
        <a href={profile.social.linkedin} target="_blank" rel="noopener noreferrer">
          Connect on LinkedIn <ArrowUpRight size={13} />
        </a>
      </div>
      <p className="credits-small">
        An independent portfolio inspired by macOS. Apple and macOS are trademarks of
        Apple Inc.
      </p>
    </div>
  )
}

export function DesktopApp({
  id,
  open,
  preferences,
  updatePreferences,
  storageAvailable,
  finder,
  updateFinder,
}: { id: WindowId; open: OpenWindow } & SettingsAppProps &
  Pick<ProjectFinderProps, 'finder' | 'updateFinder'>) {
  if (id.startsWith('project:')) return <ProjectDetail slug={id.slice(8)} open={open} />
  switch (id) {
    case 'start':
      return <StartHereApp open={open} />
    case 'about':
      return <About open={open} />
    case 'projects':
      return <ProjectFinder open={open} finder={finder} updateFinder={updateFinder} />
    case 'experience':
      return <Experience />
    case 'resume':
      return <Resume open={open} />
    case 'contact':
      return <ContactExperience context="desktop" />
    case 'terminal':
      return <TerminalApp open={open} />
    case 'credits':
      return <Credits />
    case 'settings':
      return (
        <SettingsApp
          preferences={preferences}
          updatePreferences={updatePreferences}
          storageAvailable={storageAvailable}
        />
      )
    case 'notes':
      return <FieldNotesApp open={open} />
    default:
      return (
        <div className="mac-empty">
          <Globe size={24} />
          <p>Open an app from the dock.</p>
        </div>
      )
  }
}
