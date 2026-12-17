import type { Project } from '@/types/content'
import { getArchitectureDiagram } from '@/content/architecture'
import { Chip } from '@/components/ui/Chip'
import { Card } from '@/components/ui/Card'
import { Badge, PlaceholderBadge } from '@/components/ui/Badge'
import { Cta } from '@/components/ui/Cta'
import { Reveal } from '@/components/motion/Reveal'
import { ProjectGallery } from './ProjectGallery'
import { ArrowUpRight } from 'lucide-react'

export function ProjectCaseStudy({ project }: { project: Project }) {
  // undefined while ARCHITECTURE_DIAGRAMS_ENABLED is false (the default), which
  // keeps the honest placeholder below. See src/content/architecture.ts.
  const diagram = getArchitectureDiagram(project.slug)

  return (
    <div className="page-container pb-24 pt-6">
      {/* summary + inspectable project state */}
      <div className="grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
        <Reveal>
          <p className="text-balance text-xl leading-relaxed text-fg-muted">{project.summary}</p>
          {project.description && (
            <p className="mt-5 leading-relaxed text-fg-muted">{project.description}</p>
          )}
        </Reveal>
        <Reveal delay={80}>
          <Card>
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="label-mono">Project state</p>
              <Badge tone={project.status === 'Live' ? 'accent' : 'neutral'}>
                {project.status}
              </Badge>
            </div>
            <dl className="space-y-3">
              {project.outcomes.map((o) => (
                <div key={o.label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-sm text-fg-subtle">{o.label}</dt>
                  <dd className="text-right font-medium text-fg">{o.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </Reveal>
      </div>

      {project.proof && project.proof.length > 0 && (
        <Reveal className="mt-12">
          <div className="rounded-[var(--radius-lg)] border border-success/25 bg-success/[0.055] p-6">
            <p className="label-mono mb-4 text-success">What you can inspect</p>
            <ul className="grid gap-3 md:grid-cols-2">
              {project.proof.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-fg-muted">
                  <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-success" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      )}

      {/* stack */}
      <Reveal className="mt-12">
        <p className="label-mono mb-3">Stack</p>
        <ul className="flex flex-wrap gap-2">
          {project.stack.map((tech) => (
            <li key={tech}>
              <Chip>{tech}</Chip>
            </li>
          ))}
        </ul>
      </Reveal>

      {/* problem / solution */}
      <div className="mt-16 grid gap-10 md:grid-cols-2">
        <Reveal>
          <h2 className="text-xl font-semibold text-fg">The problem</h2>
          <p className="mt-3 leading-relaxed text-fg-muted">{project.problem}</p>
        </Reveal>
        <Reveal delay={80}>
          <h2 className="text-xl font-semibold text-fg">The approach</h2>
          <p className="mt-3 leading-relaxed text-fg-muted">{project.solution}</p>
        </Reveal>
      </div>

      {/* Only verified/enabled diagrams render. No client-facing placeholders. */}
      {diagram && (
        <Reveal className="mt-16">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-fg">Architecture</h2>
            {diagram.draft && <Badge tone="warning">Draft · unverified</Badge>}
          </div>
          <figure className="mt-4">
            {/* Plain img, not next/image: the asset is an SVG, and next/image needs
                dangerouslyAllowSVG to pass one through. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={diagram.src}
              alt={diagram.alt}
              width={diagram.width}
              height={diagram.height}
              loading="lazy"
              decoding="async"
              className="w-full rounded-[var(--radius-lg)] border border-border"
            />
            {diagram.draft && (
              <figcaption className="mt-3 font-mono text-xs leading-relaxed text-fg-subtle">
                Draft — derived from this case study&apos;s own write-up, not yet verified
                against the running system.
              </figcaption>
            )}
          </figure>
        </Reveal>
      )}

      {/* challenges */}
      <div className="mt-16">
        <Reveal>
          <h2 className="text-xl font-semibold text-fg">Hard parts &amp; how I solved them</h2>
        </Reveal>
        <ul className="mt-6 space-y-4">
          {project.challenges.map((c, i) => (
            <Reveal as="li" key={c.title} delay={i * 60}>
              <Card>
                <h3 className="text-base font-semibold text-fg">{c.title}</h3>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="label-mono mb-1.5">Challenge</p>
                    <p className="text-sm leading-relaxed text-fg-muted">{c.problem}</p>
                  </div>
                  <div>
                    <p className="label-mono mb-1.5 text-accent">Solution</p>
                    <p className="text-sm leading-relaxed text-fg-muted">{c.solution}</p>
                  </div>
                </div>
              </Card>
            </Reveal>
          ))}
        </ul>
      </div>

      {project.limitations && project.limitations.length > 0 && (
        <Reveal className="mt-16">
          <div className="border-l-2 border-warning/55 pl-6">
            <h2 className="text-xl font-semibold text-fg">Limits, stated plainly</h2>
            <ul className="mt-4 space-y-3">
              {project.limitations.map((item) => (
                <li key={item} className="text-sm leading-relaxed text-fg-muted">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      )}

      {/* gallery — real product screenshots (placeholder fallback per shot) */}
      {project.gallery.length > 0 && (
        <div className="mt-16">
          <Reveal>
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-fg">Gallery</h2>
              {project.gallery.some((s) => s.placeholder) && <PlaceholderBadge />}
            </div>
          </Reveal>
          <Reveal className="mt-6">
            <ProjectGallery images={project.gallery} variant="page" />
          </Reveal>
        </div>
      )}

      {/* links */}
      {project.links.length > 0 && (
        <Reveal className="mt-16">
          <div className="flex flex-wrap gap-3">
            {project.links.map((link) => (
              <Cta key={link.href} href={link.href} variant="secondary">
                {link.label}
                <ArrowUpRight size={16} aria-hidden />
              </Cta>
            ))}
          </div>
        </Reveal>
      )}

      {/* back */}
      <div className="mt-20 border-t border-border/60 pt-8">
        <Cta href="/work" variant="ghost">
          ← All work
        </Cta>
      </div>
    </div>
  )
}
