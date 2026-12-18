import Link from 'next/link'
import Image from 'next/image'
import type { CSSProperties } from 'react'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { Project } from '@/types/content'
import { Chip } from '@/components/ui/Chip'
import { Badge, PlaceholderBadge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils/cn'
import './showcase.css'

export function ProjectCard({ project, priority = false }: { project: Project; priority?: boolean }) {
  const primary = project.primaryAction

  return (
    <article className="group panel relative flex h-full flex-col overflow-hidden rounded-[var(--radius-lg)] transition-colors duration-200 hover:border-border-strong has-[a:focus-visible]:border-border-strong">
      <Link href={`/work/${project.slug}`} className="block focus-visible:outline-offset-[-3px]">
        <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-surface-2">
          <CoverArt project={project} priority={priority} />
          {project.cover.placeholder && (
            <PlaceholderBadge className="absolute left-3 top-3" />
          )}
          <Badge
            tone={project.status === 'Live' ? 'accent' : 'neutral'}
            className="absolute right-3 top-3 border-bg/20 bg-bg/85 text-fg backdrop-blur"
          >
            {project.status === 'Live' && <span aria-hidden className="size-1.5 rounded-full bg-success" />}
            {project.status}
          </Badge>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs tracking-wide text-fg-subtle">
              {project.year} · {project.role}
            </p>
          </div>
          <h3 className="mt-2 text-xl font-semibold text-fg">
            <Link href={`/work/${project.slug}`} className="rounded-sm hover:underline hover:underline-offset-4">
              {project.title}
            </Link>
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{project.tagline}</p>
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {project.stack.slice(0, 4).map((tech) => (
              <li key={tech}>
                <Chip>{tech}</Chip>
              </li>
            ))}
            {project.stack.length > 4 && (
              <li>
                <Chip>+{project.stack.length - 4}</Chip>
              </li>
            )}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border/70 pt-4">
          {primary && (
            <a
              href={primary.href}
              {...(/^https?:/.test(primary.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] bg-fg px-4 text-sm font-medium text-bg transition-colors hover:bg-fg-muted"
            >
              {primary.label}
              <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
          <Link
            href={`/work/${project.slug}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-sm)] px-3 text-sm font-medium text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            Read case study
            <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  )
}

/**
 * Cover: the real product screenshot when present; a tasteful generated motif
 * (no missing-image boxes) for placeholders. Alt is empty because the wrapping
 * <Link> already names the project, so the image is decorative for SR users.
 */
function CoverArt({ project, priority }: { project: Project; priority: boolean }) {
  const { cover } = project
  // Built covers come in layers: the page draws the glow, the window slides into it.
  if (project.accent && cover.src.endsWith('/showcase.webp')) {
    return (
      <div className="showcase" style={{ '--glow': project.accent } as CSSProperties}>
        <div className="showcase__window">
          <Image
            src={cover.src.replace(/showcase\.webp$/, 'showcase-window.webp')}
            alt=""
            width={1360}
            height={896}
            priority={priority}
            sizes="(max-width: 1024px) calc(85vw - 2.5rem), 43vw"
          />
        </div>
      </div>
    )
  }
  if (!cover.placeholder) {
    return (
      <Image
        src={cover.src}
        alt=""
        fill
        priority={priority}
        sizes="(max-width: 1024px) calc(100vw - 3rem), 50vw"
        className="absolute inset-0 size-full object-cover object-top motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
      />
    )
  }
  return (
    <div
      className={cn(
        'absolute inset-0 grid place-items-center',
        'bg-[radial-gradient(120%_120%_at_30%_20%,oklch(0.26_0.006_60),oklch(0.18_0.004_60))]',
      )}
    >
      <span className="font-display text-5xl font-black text-fg/8 transition-colors duration-300 group-hover:text-fg/15">
        {project.title}
      </span>
    </div>
  )
}
