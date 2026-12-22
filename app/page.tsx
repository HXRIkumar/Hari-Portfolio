import { Hero } from '@/components/hero/Hero'
import { Row, Rows, Section, SectionLink } from '@/components/home/Section'
import { TextLink } from '@/components/ui/TextLink'
import { MoreProjects, OpenSource } from '@/components/work/More'
import { WorkList } from '@/components/work/WorkList'
import { about } from '@/content/about'
import { period, roles } from '@/content/experience'
import { contactLine, workIntro } from '@/content/pages'
import { siteConfig } from '@/content/site'
import { pageMetadata } from '@/lib/seo/metadata'
import styles from './page.module.css'

export const metadata = pageMetadata({ description: siteConfig.description, path: '/' })

export default function HomePage() {
  return (
    <>
      <Hero />

      <Section
        id="work"
        title="Selected work"
        className={styles.work}
        aside={
          <p>{workIntro}</p>
        }
      >
        <WorkList />
      </Section>

      <MoreProjects />
      <OpenSource />

      <Section id="experience" title="Experience">
        <Rows>
          {roles.map((r) => (
            <Row
              key={r.org}
              name={
                <>
                  <p>{r.org}</p>
                  <p className={styles.role}>{r.role}</p>
                  <p className={`mono ${styles.period}`}>{period(r)}</p>
                </>
              }
            >
              <p>{r.summary}</p>
            </Row>
          ))}
        </Rows>
        <SectionLink href="/about">Full experience and education</SectionLink>
      </Section>

      <Section id="about" title="About">
        <div className="grid">
          <p className={styles.about}>{about.intro[0]}</p>
        </div>
        <SectionLink href="/about">More about me</SectionLink>
      </Section>

      <Section
        id="contact"
        title={
          <TextLink href={`mailto:${siteConfig.email}`} arrow="right">
            Email me
          </TextLink>
        }
        titleClassName={styles.contactTitle}
        className={styles.contact}
        rule={false}
      >
        <div className={`grid ${styles.contactBody}`}>
          <p className={styles.contactLine}>{contactLine}</p>
          <ul className={styles.contactLinks}>
            <li>
              <TextLink href={siteConfig.github} arrow="up-right">
                GitHub
              </TextLink>
            </li>
            <li>
              <TextLink href={siteConfig.linkedin} arrow="up-right">
                LinkedIn
              </TextLink>
            </li>
          </ul>
        </div>
      </Section>
    </>
  )
}
