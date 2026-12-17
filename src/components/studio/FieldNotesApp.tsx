'use client'

import { useId, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ArrowUpRight, NotebookPen, Search, X } from 'lucide-react'
import { fieldNotes } from '@/content/field-notes'
import { getProject } from '@/content/projects'
import type { WindowId } from './desktop-model'
import './desktop-extras.css'

export default function FieldNotesApp({ open }: { open: (id: WindowId) => void }) {
  const searchId = useId()
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(fieldNotes[0].id)
  const [reading, setReading] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const documentRef = useRef<HTMLElement>(null)
  const index = useRef<HTMLElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const normalizedQuery = query.trim().toLowerCase()
  const visible = fieldNotes.filter((note) =>
    `${note.title} ${note.summary} ${note.topic} ${getProject(note.projectSlug)?.title ?? ''}`
      .toLowerCase()
      .includes(normalizedQuery),
  )
  const active = visible.find((note) => note.id === selectedId) ?? visible[0]
  const project = active ? getProject(active.projectSlug) : undefined
  const projectName = project?.title.split(' — ')[0]

  function selectNote(id: string) {
    setSelectedId(id)
    setReading(true)
    requestAnimationFrame(() => {
      if (documentRef.current) documentRef.current.scrollTop = 0
      heading.current?.focus({ preventScroll: true })
    })
  }

  function showIndex() {
    setReading(false)
    requestAnimationFrame(() => {
      const selected = index.current?.querySelector<HTMLButtonElement>(
        '[aria-current="true"]',
      )
      ;(selected ?? search.current)?.focus({ preventScroll: true })
    })
  }

  return (
    <div className="field-notes-app" data-reading={reading}>
      <aside className="field-notes-index">
        <header className="field-notes-index-heading">
          <NotebookPen size={18} aria-hidden="true" />
          <div>
            <h3>Field notes</h3>
            <p>Decisions behind the work</p>
          </div>
        </header>
        <div className="field-notes-search">
          <Search size={14} aria-hidden="true" />
          <label className="sr-only" htmlFor={searchId}>Search field notes</label>
          <input
            id={searchId}
            ref={search}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search notes"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear note search"
              onClick={() => {
                setQuery('')
                search.current?.focus()
              }}
            >
              <X size={12} />
            </button>
          )}
        </div>
        <p className="field-notes-count" role="status">
          {visible.length} {visible.length === 1 ? 'note' : 'notes'}
          {query ? ' found' : ' from the project archive'}
        </p>
        <nav ref={index} className="field-notes-list" aria-label="Engineering notes">
          {visible.map((note) => (
            <button
              key={note.id}
              type="button"
              aria-current={active?.id === note.id ? 'true' : undefined}
              onClick={() => selectNote(note.id)}
            >
              <span>{getProject(note.projectSlug)?.title.split(' — ')[0]}</span>
              <strong>{note.title}</strong>
              <small>{note.summary}</small>
            </button>
          ))}
          {visible.length === 0 && (
            <div className="field-notes-empty">
              <p>No notes match “{query}”.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  search.current?.focus()
                }}
              >
                Show all notes
              </button>
            </div>
          )}
        </nav>
        <p className="field-notes-index-footer">A working notebook by Hari K.</p>
      </aside>
      {active && project ? (
        <article
          key={active.id}
          ref={documentRef}
          className="field-notes-document"
          aria-label="Engineering note"
        >
          <button className="field-notes-back" type="button" onClick={showIndex}>
            <ArrowLeft size={14} aria-hidden="true" /> All field notes
          </button>
          <header className="field-notes-document-heading">
            <p className="field-notes-topic">{active.topic}</p>
            <h3 ref={heading} tabIndex={-1}>
              {active.title}
            </h3>
            <p>
              {projectName} <span aria-hidden="true">·</span> Engineering note
            </p>
          </header>
          <p className="field-notes-principle">{active.principle}</p>
          {active.sections.map((section) => (
            <section key={section.heading} className="field-notes-section">
              <h4>{section.heading}</h4>
              <p>{section.body}</p>
            </section>
          ))}
          <aside className="field-notes-boundary" aria-label="Scope of this note">
            <h4>Keep the boundary clear</h4>
            <p>{active.boundary}</p>
          </aside>
          <footer className="field-notes-links">
            <button type="button" onClick={() => open(`project:${project.slug}`)}>
              Open {projectName} project <ArrowRight size={14} aria-hidden="true" />
            </button>
            <Link href={`/work/${project.slug}`}>
              Read full case study <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </footer>
        </article>
      ) : (
        <div className="field-notes-no-document" aria-hidden="true">
          <NotebookPen size={28} />
          <p>A few decisions worth writing down.</p>
        </div>
      )}
    </div>
  )
}
