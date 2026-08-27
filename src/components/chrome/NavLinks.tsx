'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { navSections } from '@/content/site'
import { cn } from '@/lib/utils/cn'

/** Client island: workspace nav with active-route highlighting (aria-current). */
export function NavLinks() {
  const pathname = usePathname()
  return (
    <ul className="flex items-center gap-1">
      {navSections.map((s) => {
        // section anchors (e.g. /#about) are "active" only on the home route
        const isAnchor = s.href.includes('#')
        const targetPath = isAnchor ? '/' : s.href
        const active = isAnchor
          ? pathname === '/'
          : pathname === targetPath || pathname.startsWith(`${targetPath}/`)
        return (
          <li key={s.id}>
            <Link
              href={s.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative inline-flex items-center rounded-[var(--radius-sm)] px-3 py-1.5',
                'font-mono text-xs uppercase tracking-[0.12em] transition-colors duration-200',
                active ? 'text-fg' : 'text-fg-subtle hover:text-fg-muted',
              )}
            >
              {s.label}
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 -bottom-px h-px bg-accent"
                />
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
