import Link from 'next/link'
import { siteConfig } from '@/content/site'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { NavLinks } from './NavLinks'
import styles from './SiteHeader.module.css'

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={`wrap ${styles.inner}`}>
        <Link href="/" className={styles.wordmark}>
          {siteConfig.name}
        </Link>
        <div className={styles.end}>
          <nav aria-label="Main">
            <NavLinks />
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
