'use client'

/**
 * Content panels shown inside the in-screen browser (About / Work / case study).
 * Tuned to read like real SOFTWARE on a Mac (Linear / Vercel / Arc / GitHub):
 * small type, compact spacing, high information density. Built from the content
 * layer; unfilled data badged.
 *
 * ── In-screen scale knobs ────────────────────────────────────────────────────
 * LEAD/BODY/H1/H2/LABEL/Chip below are THE type scale. Smaller = denser/more
 * "software". They pair with the thin browser chrome in WorkspaceBrowser.tsx.
 */
import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronDown, ArrowUpRight } from 'lucide-react'
import { profile } from '@/content/profile'
import { projects, getProject } from '@/content/projects'
import { cn } from '@/lib/utils/cn'
import { ProjectGallery } from '@/components/sections/ProjectGallery'

const WRAP = 'mx-auto max-w-xl'
const LEAD = 'text-[0.76rem] leading-[1.5] text-fg'
const H1 = 'text-[0.95rem] font-semibold leading-tight tracking-tight text-fg'
const H2 = 'text-[0.74rem] font-semibold text-fg'
const BODY = 'text-[0.7rem] leading-[1.5] text-fg-muted'
const LABEL = 'font-mono text-[0.55rem] uppercase tracking-[0.16em] text-fg-subtle'

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-[0.6rem] tracking-wide text-fg-muted">
      {children}
    </span>
  )
}

/** A minimal guide cue that fades in gently after a beat (reduced-motion safe). */
function Cue({ children, className }: { children: React.ReactNode; className?: string }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 450)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className={cn('transition-opacity duration-700 ease-out', shown ? 'opacity-100' : 'opacity-0', className)}>
      {children}
    </div>
  )
}

export function AboutPanel() {
  return (
    <div className={`${WRAP} space-y-5`}>
      <header className="space-y-1.5">
        <h2 className={LABEL}>About</h2>
        <p className={`max-w-[32rem] ${LEAD}`}>{profile.longBio[0]}</p>
      </header>

      <div className="space-y-2">
        <p className={LABEL}>Current Focus</p>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-1.5">
          {profile.currentFocus.map((f) => (
            <li key={f} className="flex items-center gap-1.5 text-[0.72rem] text-fg">
              <span aria-hidden className="size-1 shrink-0 rounded-full bg-accent" />
              {f}
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-1.5">
        <p className={LABEL}>Selected Technologies</p>
        <ul className="flex flex-wrap gap-1">
          {profile.selectedTech.map((t) => (
            <li key={t}>
              <Chip>{t}</Chip>
            </li>
          ))}
        </ul>
      </div>

      {profile.openSource && (
        <div className="space-y-1.5">
          <p className={LABEL}>Open Source</p>
          <a
            href={profile.openSource.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex flex-wrap items-baseline gap-x-1.5 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <span className="font-mono text-[0.7rem] text-fg group-hover:underline">
              {profile.openSource.label}
            </span>
            <span className="text-[0.66rem] text-fg-muted">— {profile.openSource.description}</span>
          </a>
        </div>
      )}
    </div>
  )
}

export function WorkPanel({ onOpen }: { onOpen: (slug: string) => void }) {
  return (
    <div className={`${WRAP} space-y-2.5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={LABEL}>Selected work · {projects.length} projects</h2>
        {/* guide cue: invites the recruiter to open a project */}
        <Cue className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-1 rounded-full bg-accent motion-safe:animate-pulse" />
          <span className="font-mono text-[0.52rem] uppercase tracking-[0.18em] text-fg-subtle">
            Click a project to explore
          </span>
        </Cue>
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {projects.map((p) => (
          <li key={p.slug}>
            <button
              type="button"
              onClick={() => onOpen(p.slug)}
              className="group block w-full overflow-hidden rounded-md border border-border bg-surface-1 text-left transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-surface-2">
                {p.cover.placeholder ? (
                  <div className="grid size-full place-items-center bg-[radial-gradient(120%_120%_at_30%_20%,oklch(0.24_0.006_60),oklch(0.17_0.004_60))]">
                    <span className="font-display text-sm font-black text-fg/10 transition-colors group-hover:text-fg/20">
                      {p.title}
                    </span>
                    <span className="absolute left-1.5 top-1.5 rounded-full border border-warning/40 bg-warning/10 px-1.5 py-0.5 font-mono text-[0.48rem] uppercase tracking-[0.1em] text-warning">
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
              <div className="p-2">
                <p className="font-mono text-[0.56rem] text-fg-subtle">
                  {p.year} · {p.role}
                </p>
                <h3 className="mt-0.5 text-[0.76rem] font-semibold text-fg">{p.title}</h3>
                <p className="mt-0.5 text-[0.66rem] leading-[1.4] text-fg-muted">{p.tagline}</p>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function CaseStudyPanel({
  slug,
  onBack,
  onContinue,
}: {
  slug: string
  onBack: () => void
  onContinue?: () => void
}) {
  const project = getProject(slug)
  if (!project) return null
  return (
    <div className={`${WRAP} space-y-4 pb-2`}>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 rounded border border-border bg-surface-1 px-2 py-1 font-mono text-[0.56rem] uppercase tracking-[0.12em] text-fg-muted transition-colors hover:border-border-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <ChevronLeft size={11} aria-hidden /> Back to work
      </button>

      <header className="space-y-1">
        <p className="font-mono text-[0.56rem] text-fg-subtle">
          {project.year} · {project.role}
        </p>
        <h2 className={H1} data-cs-focus tabIndex={-1}>
          {project.title}
        </h2>
        <p className={`max-w-[32rem] ${BODY}`}>{project.summary}</p>
      </header>

      {project.links.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {project.links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded border border-border bg-surface-1 px-2 py-1 font-mono text-[0.58rem] uppercase tracking-[0.1em] text-fg-muted transition-colors hover:border-border-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {l.label}
              <ArrowUpRight size={10} aria-hidden />
            </a>
          ))}
        </div>
      )}

      {project.description && <p className={`max-w-[32rem] ${BODY}`}>{project.description}</p>}

      <div className="rounded-md border border-border bg-surface-1 p-2.5">
        <p className={`${LABEL} mb-1.5`}>Outcomes</p>
        <dl className="grid gap-2.5 sm:grid-cols-2">
          {project.outcomes.map((o) => (
            <div key={o.label}>
              <dt className="text-[0.6rem] text-fg-subtle">{o.label}</dt>
              <dd className="mt-0.5 text-[0.74rem] font-medium text-fg">{o.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <h3 className={H2}>The problem</h3>
          <p className={`mt-1 ${BODY}`}>{project.problem}</p>
        </div>
        <div>
          <h3 className={H2}>The approach</h3>
          <p className={`mt-1 ${BODY}`}>{project.solution}</p>
        </div>
      </div>

      {project.challenges.length > 0 && (
        <div className="space-y-2">
          <p className={LABEL}>The hard parts</p>
          <ul className="space-y-2">
            {project.challenges.map((c) => (
              <li key={c.title} className="rounded-md border border-border bg-surface-1 p-2.5">
                <h4 className="text-[0.72rem] font-semibold text-fg">{c.title}</h4>
                <p className="mt-1 text-[0.68rem] leading-[1.5] text-fg-subtle">{c.problem}</p>
                <p className="mt-1 text-[0.68rem] leading-[1.5] text-fg-muted">
                  <span className="text-accent">→ </span>
                  {c.solution}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {project.gallery.length > 0 && (
        <div className="space-y-2">
          <p className={LABEL}>Gallery</p>
          <ProjectGallery images={project.gallery} variant="compact" />
        </div>
      )}

      <div className="space-y-1.5">
        <p className={LABEL}>Stack</p>
        <ul className="flex flex-wrap gap-1">
          {project.stack.map((t) => (
            <li key={t}>
              <Chip>{t}</Chip>
            </li>
          ))}
        </ul>
      </div>

      {/* exit cue: scroll to continue past the laptop, or go back — never trapped */}
      <Cue className="flex flex-col items-center gap-2 border-t border-border/60 pt-4">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex flex-col items-center gap-1 text-fg-subtle transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="font-mono text-[0.54rem] uppercase tracking-[0.18em]">Scroll to continue</span>
          <ChevronDown size={14} aria-hidden className="motion-safe:animate-bounce" />
        </button>
        <button
          type="button"
          onClick={onBack}
          className="font-mono text-[0.54rem] uppercase tracking-[0.12em] text-fg-muted transition-colors hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          ← Back to work
        </button>
      </Cue>
    </div>
  )
}
