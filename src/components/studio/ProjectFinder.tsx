'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Check, Eye, LayoutGrid, List, Search, X } from 'lucide-react'
import { projects } from '@/content/projects'
import type { Project } from '@/types/content'
import type { FinderPreferences, WindowId } from './desktop-model'
import { wrapModalTab } from './modal-keyboard'

export interface ProjectFinderProps {
  open: (id: WindowId) => void
  finder: FinderPreferences
  updateFinder: (change: Partial<FinderPreferences>) => void
}

function ProofImage({ project }: { project: Project }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={project.cover.src}
      alt={project.cover.alt}
      loading="lazy"
      decoding="async"
      width={project.cover.width}
      height={project.cover.height}
    />
  )
}

function QuickLook({
  project,
  open,
  close,
}: {
  project: Project
  open: ProjectFinderProps['open']
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    const key = (event: KeyboardEvent) => wrapModalTab(event, element)
    element.addEventListener('keydown', key)
    if (!element.open) element.showModal()
    // Removing a dialog removes it from the top layer. Calling close in the
    // cleanup would emit onClose during Strict Mode's setup rehearsal.
    return () => element.removeEventListener('keydown', key)
  }, [])
  return (
    <dialog
      ref={dialog}
      className="finder-quicklook"
      aria-label={`Quick Look: ${project.title}`}
      onClose={close}
    >
      <header>
        <span>
          <Eye size={16} /> Quick Look
        </span>
        <button aria-label="Close Quick Look" onClick={() => dialog.current?.close()}>
          <X size={17} />
        </button>
      </header>
      <div className="finder-quicklook-content">
        <div className="finder-quicklook-image">
          <ProofImage project={project} />
          {project.cover.placeholder && <span className="mac-badge">Placeholder</span>}
        </div>
        <p className="app-eyebrow">
          {project.status} · {project.year}
        </p>
        <h3>{project.title}</h3>
        <p>{project.summary}</p>
        <dl>
          <div>
            <dt>My role</dt>
            <dd>{project.role}</dd>
          </div>
          <div>
            <dt>Built with</dt>
            <dd>{project.stack.slice(0, 5).join(' · ')}</dd>
          </div>
        </dl>
        {project.proof?.[0] && (
          <div className="finder-proof">
            <Check size={16} />
            <p>{project.proof[0]}</p>
          </div>
        )}
        {project.limitations?.[0] && (
          <details>
            <summary>Scope &amp; current limits</summary>
            <p>{project.limitations[0]}</p>
          </details>
        )}
      </div>
      <footer>
        <span>Portfolio preview · not a local file</span>
        <button
          className="mac-primary"
          onClick={() => {
            dialog.current?.close()
            open(`project:${project.slug}`)
          }}
        >
          Open project <ArrowUpRight size={14} />
        </button>
      </footer>
    </dialog>
  )
}

export function ProjectFinder({ open, finder, updateFinder }: ProjectFinderProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All work')
  const [preview, setPreview] = useState<Project | null>(null)
  const visible = projects
    .filter(
      (project) =>
        `${project.title} ${project.tagline} ${project.stack.join(' ')}`
          .toLowerCase()
          .includes(query.trim().toLowerCase()) &&
        (filter === 'All work' ||
          (filter === 'Live & demos'
            ? ['Live', 'Interactive demo'].includes(project.status)
            : project.category === 'ai')),
    )
    .sort((a, b) =>
      finder.sort === 'name'
        ? a.title.localeCompare(b.title)
        : finder.sort === 'year'
          ? b.year.localeCompare(a.year)
          : 0,
    )

  function reset() {
    setQuery('')
    setFilter('All work')
  }

  return (
    <div className="projects-app finder-app">
      <header className="app-section-heading">
        <div>
          <p className="app-eyebrow">PROJECT FINDER</p>
          <h3>Ideas, made real.</h3>
          <p>Browse the evidence. Open a project for the decisions and details.</p>
        </div>
        <label className="project-search">
          <Search size={14} />
          <span className="sr-only">Search projects</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search projects or tools"
          />
        </label>
      </header>
      <div className="project-filters" aria-label="Filter projects">
        {['All work', 'Live & demos', 'AI systems'].map((item) => (
          <button
            key={item}
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="finder-toolbar">
        <p role="status">
          {visible.length} of {projects.length} projects
          {query.trim() ? ` · “${query.trim()}”` : ''}
        </p>
        <div className="finder-display-options">
          <label>
            <span className="sr-only">Sort projects</span>
            <select
              aria-label="Sort projects"
              value={finder.sort}
              onChange={(event) =>
                updateFinder({ sort: event.target.value as FinderPreferences['sort'] })
              }
            >
              <option value="selected">Selected order</option>
              <option value="name">Name A–Z</option>
              <option value="year">Newest year</option>
            </select>
          </label>
          <div className="finder-view-toggle" role="group" aria-label="Project view">
            <button
              aria-label="Gallery view"
              aria-pressed={finder.view === 'gallery'}
              onClick={() => updateFinder({ view: 'gallery' })}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              aria-label="List view"
              aria-pressed={finder.view === 'list'}
              onClick={() => updateFinder({ view: 'list' })}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>
      {finder.view === 'gallery' ? (
        <div className="mac-project-grid">
          {visible.map((project) => (
            <article key={project.slug} className="finder-gallery-item">
              <button
                className="mac-project-card"
                onClick={() => open(`project:${project.slug}`)}
                aria-label={`Open ${project.title}`}
                onKeyDown={(event) => {
                  if (event.key === ' ') {
                    event.preventDefault()
                    setPreview(project)
                  }
                }}
              >
                <div className="mac-project-image">
                  <ProofImage project={project} />
                  {project.cover.placeholder && (
                    <span className="mac-badge">Placeholder</span>
                  )}
                </div>
                <div className="mac-project-info">
                  <span
                    className={`mac-project-status ${project.status === 'Live' ? 'is-live' : ''}`}
                  >
                    <i />
                    {project.status}
                  </span>
                  <h4>
                    {project.title.split(' — ')[0]}
                    <ArrowUpRight size={15} />
                  </h4>
                  <p>{project.tagline}</p>
                  <span className="mac-project-stack">
                    {project.stack.slice(0, 3).join(' · ')}
                  </span>
                </div>
              </button>
              <button
                className="finder-preview-button"
                onClick={() => setPreview(project)}
                aria-label={`Quick Look: ${project.title}`}
              >
                <Eye size={13} /> Quick Look <kbd>space</kbd>
              </button>
            </article>
          ))}
        </div>
      ) : visible.length > 0 ? (
        <div className="finder-table-wrap">
          <table className="finder-table">
            <caption className="sr-only">Portfolio projects</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Status</th>
                <th scope="col" className="finder-year">
                  Year
                </th>
                <th scope="col">
                  <span className="sr-only">Preview</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {visible.map((project) => (
                <tr key={project.slug}>
                  <th scope="row">
                    <button
                      onClick={() => open(`project:${project.slug}`)}
                      onKeyDown={(event) => {
                        if (event.key === ' ') {
                          event.preventDefault()
                          setPreview(project)
                        }
                      }}
                    >
                      <ProofImage project={project} />
                      <span>
                        <strong>{project.title.split(' — ')[0]}</strong>
                        <small>{project.stack.slice(0, 2).join(' · ')}</small>
                      </span>
                    </button>
                  </th>
                  <td>
                    <span className="finder-list-status">{project.status}</span>
                  </td>
                  <td className="finder-year">{project.year}</td>
                  <td>
                    <button
                      className="finder-row-preview"
                      aria-label={`Quick Look: ${project.title}`}
                      onClick={() => setPreview(project)}
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {visible.length === 0 && (
        <div className="mac-empty">
          <Search size={28} />
          <h3>No matching projects</h3>
          <p>Try a project name or a technology like React or Python.</p>
          <button className="mac-text-button" onClick={reset}>
            Show all projects
          </button>
        </div>
      )}
      <footer className="finder-footnote">
        <span>Enter opens · Space previews</span>
        <span>Public portfolio collection</span>
      </footer>
      {preview && (
        <QuickLook
          key={preview.slug}
          project={preview}
          open={open}
          close={() => setPreview(null)}
        />
      )}
    </div>
  )
}
