import { TextLink } from '@/components/ui/TextLink'
import { education, period, roles } from '@/content/experience'
import { contributions } from '@/content/more'
import { projects } from '@/content/projects'
import { resume } from '@/content/resume'
import { siteConfig } from '@/content/site'
import { pageMetadata } from '@/lib/seo/metadata'
import styles from './page.module.css'

export const metadata = pageMetadata({ ...resume.seo, path: '/resume' })

const contact = [
  { label: siteConfig.email, href: `mailto:${siteConfig.email}` },
  { label: siteConfig.url.replace(/^https?:\/\//, ''), href: siteConfig.url },
  { label: siteConfig.github.replace(/^https:\/\//, ''), href: siteConfig.github },
  { label: siteConfig.linkedin.replace(/^https:\/\/www\./, '').replace(/\/$/, ''), href: siteConfig.linkedin },
]

// The PDF is printed from this page, so its links are absolute.
const caseStudy = (slug: string) => `${siteConfig.url}/work/${slug}`

/** Renders `code` spans in contribution text. */
function withCode(text: string) {
  return text.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
}

export default function ResumePage() {
  return (
    <article className={`wrap ${styles.page}`}>
      <header className={`grid ${styles.head}`}>
        <h1 className={styles.name}>
          <span className={styles.nameLine}>{siteConfig.name}</span>
          <span className="visually-hidden">, </span>
          <span className={styles.role}>{siteConfig.jobTitle}</span>
        </h1>
        <p className={`no-print ${styles.download}`}>
          <a className="link" href={siteConfig.resumePdf} download>
            Download PDF
          </a>
        </p>
        <ul className={`mono ${styles.contact}`} aria-label="Contact">
          <li>{siteConfig.location}</li>
          {contact.map((c) => (
            <li key={c.href}>
              <TextLink href={c.href}>{c.label}</TextLink>
            </li>
          ))}
        </ul>
        <p className={styles.summary}>{resume.summary}</p>
      </header>

      <section className={`grid ${styles.block}`} aria-labelledby="experience">
        <h2 id="experience" className={styles.heading}>
          Experience
        </h2>
        <div className={styles.body}>
          {roles.map((r) => (
            <div key={r.org} className={styles.entry}>
              <div className={styles.entryHead}>
                <h3 className={styles.title}>
                  {r.org}
                  <span className={styles.titleSoft}>, {r.role}</span>
                </h3>
                <p className={`mono ${styles.meta}`}>
                  {period(r)} · {r.place}
                </p>
              </div>
              {r.points.map((p) => (
                <p key={p} className={styles.text}>
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className={`grid ${styles.block}`} aria-labelledby="projects">
        <h2 id="projects" className={styles.heading}>
          Selected projects
        </h2>
        <div className={styles.body}>
          {projects.map((p) => (
            <div key={p.slug} className={styles.entry}>
              <div className={styles.entryHead}>
                <h3 className={styles.title}>
                  <TextLink href={caseStudy(p.slug)}>{p.name}</TextLink>
                </h3>
                <ul className={`mono ${styles.meta} ${styles.tags}`} aria-label={`${p.name} stack`}>
                  {p.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <p className={styles.text}>
                {p.line}{' '}
                <strong className={`figure ${styles.figure}`}>{p.evidence.figure}</strong> {p.evidence.claim}
                <span className={styles.soft}>, vs {p.evidence.baseline}.</span>
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className={`grid ${styles.block}`} aria-labelledby="open-source">
        <h2 id="open-source" className={styles.heading}>
          Open source
        </h2>
        <div className={styles.body}>
          {contributions.map((c) => (
            <div key={c.href} className={styles.entry}>
              <div className={styles.entryHead}>
                <h3 className={styles.title}>
                  <TextLink href={c.href}>
                    {c.project} #{c.href.split('/').pop()}
                  </TextLink>
                </h3>
                <p className={`mono ${styles.meta}`}>{c.repo}</p>
              </div>
              <p className={styles.text}>
                {withCode(c.what)} {c.state}.
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className={`grid ${styles.block}`} aria-labelledby="skills">
        <h2 id="skills" className={styles.heading}>
          Skills
        </h2>
        <dl className={`${styles.body} ${styles.skills}`}>
          {resume.skills.map((s) => (
            <div key={s.group} className={styles.skill}>
              <dt className={styles.skillGroup}>{s.group}</dt>
              <dd className={styles.text}>{s.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={`grid ${styles.block}`} aria-labelledby="education">
        <h2 id="education" className={styles.heading}>
          Education
        </h2>
        <div className={styles.body}>
          <div className={styles.entryHead}>
            <h3 className={styles.title}>{education.school}</h3>
            <p className={`mono ${styles.meta}`}>
              {period(education)} · {education.place}
            </p>
          </div>
          <p className={styles.text}>{education.degree}</p>
        </div>
      </section>
    </article>
  )
}
