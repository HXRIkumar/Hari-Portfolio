import Link from 'next/link'
import { NavLinks } from './NavLinks'
import { MobileNav } from './MobileNav'
import { profile } from '@/content/profile'

/** Global chrome — the "OS menubar". Server component with a client NavLinks island. */
export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="page-container">
        <nav
          aria-label="Primary"
          className="mt-3 flex items-center justify-between rounded-[var(--radius-lg)] border border-border bg-bg/70 px-4 py-2.5 backdrop-blur-xl"
        >
          <Link
            href="/"
            className="group flex items-center gap-2.5"
          >
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-[var(--radius-sm)] border border-border-strong bg-surface-2 font-display text-[0.7rem] font-bold text-fg"
            >
              {profile.initials}
            </span>
            <span className="font-display text-sm font-bold tracking-tight text-fg">
              {profile.name}
              <span className="sr-only"> — home</span>
            </span>
          </Link>

          <div className="hidden md:block">
            <NavLinks />
          </div>

          <MobileNav />
        </nav>
      </div>
    </header>
  )
}
