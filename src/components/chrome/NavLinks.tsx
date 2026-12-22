'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { navSections, RESUME_URL } from '@/content/site'
import { cn } from '@/lib/utils/cn'

/** Client island: workspace nav with active-route highlighting (aria-current). */
export function NavLinks() {
  const pathname = usePathname()
  return (
    <ul className="flex items-center gap-1">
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
              className={cn('site-header__link', active && 'is-current')}
            >
              {s.label}
            </Link>
          </li>
        )
      })}
      <li><a href={RESUME_URL} className="site-header__link">Résumé</a></li>
    </ul>
  )
}
