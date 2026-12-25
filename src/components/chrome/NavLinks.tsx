'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { navSections } from '@/content/site'
import { cn } from '@/lib/utils/cn'

/** Client island: top-bar links with active-route highlighting (aria-current). */
export function NavLinks() {
  const pathname = usePathname()
  return (
    <ul className="flex items-center gap-2">
      {navSections.map((s) => {
        // Section anchors (/#work) are in-page jumps, never "the current page";
        // only real routes get aria-current.
        const isAnchor = s.href.includes('#')
        const active = !isAnchor && (pathname === s.href || pathname.startsWith(`${s.href}/`))
        return (
          <li key={s.id}>
            <Link
              href={s.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative inline-flex min-h-11 items-center px-3',
                'text-sm transition-colors duration-200',
                active ? 'text-fg' : 'text-fg-muted hover:text-fg',
              )}
            >
              {s.label}
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-x-3 bottom-2 h-px bg-accent"
                />
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
