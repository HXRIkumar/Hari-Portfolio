import type { Metadata } from 'next'
import { TextLink } from '@/components/ui/TextLink'
import styles from './not-found.module.css'

export const metadata: Metadata = { title: 'Page not found' }

export default function NotFound() {
  return (
    <div className={`wrap section ${styles.page}`}>
      <p className="label">404</p>
      <h1 className={styles.title}>Page not found</h1>
      <p className="lead soft">This page does not exist, or it moved when I rebuilt the site.</p>
      <p className={styles.links}>
        <TextLink href="/" arrow="right">
          Home
        </TextLink>
        <TextLink href="/work" arrow="right">
          All work
        </TextLink>
        <TextLink href="/resume" arrow="right">
          Résumé
        </TextLink>
      </p>
    </div>
  )
}
