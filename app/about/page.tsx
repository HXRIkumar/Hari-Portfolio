import type { Metadata } from 'next'
import { about } from '@/content/about'
import { education, period, roles } from '@/content/experience'

export const metadata: Metadata = { title: about.seo.title, description: about.seo.description }

// Stub: renders the data unstyled. The about page builder replaces it.
export default function AboutPage() {
  return (
    <div className="wrap">
      <h1>About</h1>
      {about.intro.map((t) => (
        <p key={t}>{t}</p>
      ))}
      <h2>How I work</h2>
      <ul>
        {about.howIWork.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <h2>Experience</h2>
      {roles.map((r) => (
        <section key={r.org}>
          <h3>
            {r.org}, {r.role}
          </h3>
          <p>
            {period(r)}, {r.place}
          </p>
          {r.points.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </section>
      ))}
      <h2>Education</h2>
      <p>
        {education.school}, {education.degree}, {period(education)}, {education.place}
      </p>
    </div>
  )
}
