import type { ReactNode } from 'react'
import { TextLink } from '@/components/ui/TextLink'
import styles from './Section.module.css'

interface SectionProps {
  id: string
  title: ReactNode
  /** A short note set against the heading's baseline, on the right. */
  aside?: ReactNode
  children: ReactNode
  className?: string
  titleClassName?: string
  /** Off when the heading is itself an underlined link. */
  rule?: boolean
}

/** A home or work page section: heading, an ink rule, then the content. */
export function Section({ id, title, aside, children, className, titleClassName, rule = true }: SectionProps) {
  const titleId = `${id}-title`
  return (
    <section id={id} aria-labelledby={titleId} className={className ? `${styles.section} ${className}` : styles.section}>
      <div className="wrap">
        <div className={`grid ${styles.head}`}>
          <h2 id={titleId} className={titleClassName ? `${styles.title} ${titleClassName}` : styles.title}>
            {title}
          </h2>
          {aside ? <div className={styles.aside}>{aside}</div> : null}
        </div>
        <div className={rule ? styles.body : undefined}>{children}</div>
      </div>
    </section>
  )
}

/** Compact rows: a name on the left, a line or two on the right. */
export function Rows({ children }: { children: ReactNode }) {
  return <ul className={styles.rows}>{children}</ul>
}

export function Row({ name, children }: { name: ReactNode; children: ReactNode }) {
  return (
    <li className={`grid ${styles.row}`}>
      <div className={styles.name}>{name}</div>
      <div className={styles.text}>{children}</div>
    </li>
  )
}

/** The link that closes a section, e.g. to /about. */
export function SectionLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="grid">
      <p className={styles.after}>
        <TextLink href={href} arrow="right">
          {children}
        </TextLink>
      </p>
    </div>
  )
}
