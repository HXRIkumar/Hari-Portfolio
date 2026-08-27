import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'

interface Crumb {
  label: string
  href: string
}

interface PageHeroProps {
  eyebrow: string
  title: string
  intro?: ReactNode
  crumbs?: Crumb[]
  children?: ReactNode
}

/** Top block for inner routes — clears the fixed header and sets the page H1. */
export function PageHero({ eyebrow, title, intro, crumbs, children }: PageHeroProps) {
  return (
    <div className="page-container pb-4 pt-32 sm:pt-36">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1.5 font-mono text-xs text-fg-subtle">
            {crumbs.map((c, i) => (
              <li key={c.href} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight size={12} aria-hidden className="text-fg-subtle/60" />}
                <Link href={c.href} className="transition-colors hover:text-fg">
                  {c.label}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <p className="label-mono mb-4">{eyebrow}</p>
      <h1
        className="max-w-3xl font-display font-bold tracking-tight text-fg"
        style={{ fontSize: 'clamp(2.25rem, 5vw, 3.75rem)', lineHeight: 1.02 }}
      >
        {title}
      </h1>
      {intro && <div className="mt-5 max-w-2xl text-balance text-lg text-fg-muted">{intro}</div>}
      {children}
    </div>
  )
}
