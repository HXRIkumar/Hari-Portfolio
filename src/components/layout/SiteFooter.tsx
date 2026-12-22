import { siteConfig } from '@/content/site'
import { Arrow } from '@/components/ui/Arrow'
import styles from './SiteFooter.module.css'

const links = [
  { label: 'Email', href: `mailto:${siteConfig.email}`, external: false },
  { label: 'GitHub', href: siteConfig.github, external: true },
  { label: 'LinkedIn', href: siteConfig.linkedin, external: true },
  { label: 'About', href: '/about', external: false },
  { label: 'Résumé', href: '/resume', external: false },
]

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className="wrap">
        <div className="grid">
          <p className={styles.sign}>Hari K, Chennai.</p>
          <ul className={styles.links}>
            {links.map((link) => (
              <li key={link.label}>
                <a href={link.href}>
                  {link.label}
                  {link.external ? <Arrow direction="up-right" className={styles.arrow} /> : null}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className={styles.base}>
          Built by me; the source is{' '}
          <a className="link" href={siteConfig.sourceRepo}>
            on GitHub
          </a>
          .
        </p>
      </div>
    </footer>
  )
}
