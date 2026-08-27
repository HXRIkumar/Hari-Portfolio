import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { Project } from '@/types/content'
import { Chip } from '@/components/ui/Chip'
import { PlaceholderBadge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils/cn'

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="group panel relative overflow-hidden rounded-[var(--radius-lg)] transition-colors duration-200 hover:border-border-strong has-[a:focus-visible]:border-border-strong has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-accent">
      <Link
        href={`/work/${project.slug}`}
        className="block focus-visible:outline-none"
        aria-label={`${project.title} — ${project.tagline}`}
      >
        {/* cover */}
        <div className="relative aspect-[16/10] overflow-hidden border-b border-border bg-surface-2">
          <CoverArt project={project} />
          {project.cover.placeholder && (
            <PlaceholderBadge className="absolute left-3 top-3" />
          )}
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-xs tracking-wide text-fg-subtle">
              {project.year} · {project.role}
            </p>
            <ArrowUpRight
              size={16}
              aria-hidden
              className="text-fg-subtle transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg"
            />
          </div>
          <h3 className="mt-2 text-lg font-semibold text-fg">{project.title}</h3>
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
      </Link>
    </article>
  )
}

/**
 * Cover: the real product screenshot when present; a tasteful generated motif
 * (no missing-image boxes) for placeholders. Alt is empty because the wrapping
 * <Link> already names the project, so the image is decorative for SR users.
 */
function CoverArt({ project }: { project: Project }) {
  const { cover } = project
  if (!cover.placeholder) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={cover.src}
        alt=""
        width={cover.width}
        height={cover.height}
        loading="lazy"
        decoding="async"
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
