import Link from 'next/link'
import { NavLinks } from './NavLinks'
import { MobileNav } from './MobileNav'
import { PaletteSwitcher } from './PaletteSwitcher'
import { profile } from '@/content/profile'

/** Site header: a plain bar that fades into the page instead of ending in a line. */
export function SiteHeader() {
  return (
    <header className="site-header">
      <nav aria-label="Primary" className="page-container site-header__bar">
        <Link href="/" className="site-header__name">
          {profile.name}
          <span className="sr-only"> — home</span>
        </Link>
        <div className="site-header__links"><NavLinks /></div>
        <PaletteSwitcher />
        <MobileNav />
      </nav>
    </header>
  )
}
