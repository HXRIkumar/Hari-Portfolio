import Link from 'next/link'
import { Arrow } from '@/components/ui/Arrow'
import { TextLink } from '@/components/ui/TextLink'
import { heroLead, heroLinks, heroMeta, heroResults } from '@/content/hero'
import { siteConfig } from '@/content/site'
import styles from './Hero.module.css'
import { HeroTitle } from './HeroTitle'

/** Tabular digits, but a proportional point, so "83.2%" does not open a gap at the decimal. */
function Figure({ value }: { value: string }) {
  const [whole, ...rest] = value.split('.')
  if (!rest.length) return value
  return (
    <>
      {whole}
      <span className={styles.point}>.</span>
      {rest.join('.')}
    </>
  )
}

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`wrap ${styles.inner}`}>
        <p className={styles.meta}>
          <span>{heroMeta.place}</span>
          <span>{heroMeta.school}</span>
          <span className={styles.open}>{heroMeta.open}</span>
        </p>

        <HeroTitle name={siteConfig.name} role={siteConfig.jobTitle} />

        <p className={styles.lead}>{heroLead}</p>
        <ul className={styles.links}>
          {heroLinks.map((link) => (
            <li key={link.label}>
              <TextLink href={link.href}>{link.label}</TextLink>
            </li>
          ))}
        </ul>

        <ul className={`grid ${styles.results}`} aria-label="Results">
          {heroResults.map((r) => (
            <li key={r.href} className={styles.result}>
              <p className={styles.head}>
                <span>
                  <Link href={r.href} className={styles.project}>
                    {r.name}
                    <span className="visually-hidden">, case study</span>
                  </Link>
                  <span className={styles.kind}> · {r.kind}</span>
                </span>
                <Arrow direction="right" className={styles.go} />
              </p>
              <p className={`figure ${styles.figure}`}>
                <Figure value={r.figure} />
              </p>
              <p className={styles.text}>
                {r.label}{' '}
                <span className={styles.baseline}>vs {r.baseline}</span>
              </p>
              <a className={`mono ${styles.source}`} href={r.source.href}>
                <span className="visually-hidden">Source file: </span>
                {r.source.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
