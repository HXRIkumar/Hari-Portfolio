import Link from 'next/link'
import { nav, siteConfig } from '@/content/site'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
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
            <ul className={styles.nav}>
              {nav.map((item) => (
                <li key={item.href} className={item.onPhone ? undefined : styles.wide}>
                  <Link href={item.href}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
