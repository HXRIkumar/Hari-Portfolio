import Link from 'next/link'
import { NavLinks } from './NavLinks'
import { MobileNav } from './MobileNav'
import { HkMark } from './HkMark'
import { profile } from '@/content/profile'

/** Global top bar: full width, translucent, one hairline. Server component with client nav islands. */
export function SiteHeader() {
  return (
    <header className="topbar">
      <nav aria-label="Primary" className="page-container topbar__inner">
        <Link href="/" className="topbar__home">
          <HkMark size={22} draw />
          <span>
            {profile.name}
            <span className="sr-only"> — home</span>
          </span>
        </Link>

        <div className="hidden md:block">
          <NavLinks />
        </div>

        <MobileNav />
      </nav>
    </header>
  )
}
