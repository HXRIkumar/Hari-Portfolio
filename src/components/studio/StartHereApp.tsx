'use client'

import { ArrowRight, ArrowUpRight, Check, FileText } from 'lucide-react'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import type { WindowId } from './desktop-model'

const selected = ['pulsepoll', 'retailiq'].flatMap((slug) => {
  const project = projects.find((item) => item.slug === slug)
  return project ? [project] : []
})

/** A useful first screen, not an empty OS impersonation. All proof comes from
 * the same public content layer as the routed project case studies. */
export function StartHereApp({ open }: { open: (id: WindowId) => void }) {
  return (
    <article className="start-here-app">
      <header className="start-intro">
        <p className="app-eyebrow">HARI K · SELECTED WORK</p>
        <h3>
          Good software starts
          <br />{' '}
          with a real problem.
        </h3>
        <p className="start-role">{profile.roles[0]}</p>
        <p className="start-description">
          <span>{profile.tagline}</span>{' '}
          <span className="start-guide-copy">Explore the products, the decisions behind them, and the evidence you can inspect.</span>
        </p>
        <div className="start-actions">
          <button className="mac-primary" onClick={() => open('projects')}>
            Browse all work <ArrowRight size={15} />
          </button>
          <button className="mac-secondary" onClick={() => open('contact')}>
            Talk about a role or project <ArrowUpRight size={14} />
          </button>
        </div>
      </header>

      <section className="start-selected" aria-label="Two places to start">
        <div className="start-section-label">
          <h4>Two places to start</h4>
          <span>Open the work. See the details.</span>
        </div>
        <div className="start-proof-grid">
          {selected.map((project) => (
            <button
              key={project.slug}
              className="start-proof-card"
              onClick={() => open(`project:${project.slug}`)}
            >
              <div className="start-proof-image">
                {/* Optimized local evidence; no on-demand image transform on entry. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={project.cover.src}
                  alt={project.cover.alt}
                  width={project.cover.width}
                  height={project.cover.height}
                  loading="lazy"
                  decoding="async"
                />
                {project.cover.placeholder && (
                  <span className="mac-badge">Placeholder</span>
                )}
              </div>
              <div className="start-proof-copy">
                <span className="start-proof-status">
                  {project.status} ·{' '}
                  {project.category === 'product'
                    ? 'Product engineering'
                    : 'Software engineering'}
                </span>
                <h5>
                  {project.title.split(' — ')[0]} <ArrowUpRight size={15} />
                </h5>
                <p>{project.tagline}</p>
                <span className="start-proof-stack">
                  {project.stack.slice(0, 3).join(' · ')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <footer className="start-bottom">
        <div>
          <Check size={16} />
          <p>
            <strong>Evidence over promises.</strong>
            <span>Case studies separate what works from current limits.</span>
          </p>
        </div>
        <div className="start-bottom-actions">
          <button onClick={() => open('resume')}>
            <FileText size={14} /> Public profile
          </button>
          <button onClick={() => open('notes')}>
            Engineering notes <ArrowRight size={14} />
          </button>
        </div>
      </footer>
    </article>
  )
}
