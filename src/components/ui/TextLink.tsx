import Link from 'next/link'
import type { ReactNode } from 'react'
import { Arrow } from './Arrow'

interface Props {
  href: string
  children: ReactNode
  /** Draw an arrow after the text: 'right' for in-site, 'up-right' for other sites. */
  arrow?: 'right' | 'up-right'
  className?: string
}

/** Underlined text link. External and mailto links render a plain <a>. */
export function TextLink({ href, children, arrow, className }: Props) {
  const cls = className ? `link ${className}` : 'link'
  const content = (
    <>
      {children}
      {arrow ? <Arrow direction={arrow} /> : null}
    </>
  )
  return href.startsWith('/') || href.startsWith('#') ? (
    <Link href={href} className={cls}>
      {content}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {content}
    </a>
  )
}
