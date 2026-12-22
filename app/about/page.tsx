import { about } from '@/content/about'
import { education, period, roles } from '@/content/experience'
import { siteConfig } from '@/content/site'
import { TextLink } from '@/components/ui/TextLink'
import { pageMetadata } from '@/lib/seo/metadata'
import s from './page.module.css'

export const metadata = pageMetadata({ ...about.seo, path: '/about' })

export default function AboutPage() {
  return (
    <article className={`wrap ${s.page}`}>
      <header className={`grid ${s.head}`}>
        <h1 className={s.title}>About</h1>
        <div className={s.intro}>
          {about.intro.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
      </header>

      <section className={`grid ${s.section}`} aria-labelledby="how-i-work">
        <h2 id="how-i-work" className={s.h2}>
          How I work
        </h2>
        <ol className={s.rules}>
          {about.howIWork.map((t, i) => (
            <li key={t} className={s.rule}>
              <span className={`mono soft ${s.num}`} aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <p>{t}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="experience" className={`grid ${s.section}`} aria-labelledby="experience-title">
        <h2 id="experience-title" className={s.h2}>
          Experience
        </h2>
        <div className={s.entries}>
          {roles.map((r) => (
            <div key={r.org} className={s.entry}>
              <div className={s.entryHead}>
                <h3 className={s.h3}>{r.org}</h3>
                <p className={`mono soft ${s.when}`}>{period(r)}</p>
              </div>
              <p className={s.role}>
                {r.role}
                <span className="soft">, {r.place}</span>
              </p>
              <div className={s.points}>
                {r.points.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={`grid ${s.section}`} aria-labelledby="education">
        <h2 id="education" className={s.h2}>
          Education
        </h2>
        <div className={s.entries}>
          <div className={s.entry}>
            <div className={s.entryHead}>
              <h3 className={s.h3}>{education.school}</h3>
              <p className={`mono soft ${s.when}`}>{period(education)}</p>
            </div>
            <p className={s.role}>
              {education.degree}
              <span className="soft">, {education.place}</span>
            </p>
          </div>
        </div>
      </section>

      <section className={`grid ${s.section} ${s.contact}`} aria-labelledby="contact">
        <h2 id="contact" className={s.contactHead}>
          <TextLink href={`mailto:${siteConfig.email}`} arrow="right">
            Email me
          </TextLink>
        </h2>
        <p className={`mono soft ${s.address}`}>{siteConfig.email}</p>
      </section>
    </article>
  )
}
