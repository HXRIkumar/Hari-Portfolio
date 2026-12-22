'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { nav } from '@/content/site'
import styles from './SiteHeader.module.css'

/** The header links: aria-current is "page" on the page itself and "true" inside its section. */
export function NavLinks() {
  const pathname = usePathname()
  return (
    <ul className={styles.nav}>
      {nav.map((item) => {
        const current =
          pathname === item.href ? 'page' : pathname.startsWith(`${item.href}/`) ? 'true' : undefined
        return (
          <li key={item.href} className={item.onPhone ? undefined : styles.wide}>
            <Link href={item.href} aria-current={current}>
              {item.label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
