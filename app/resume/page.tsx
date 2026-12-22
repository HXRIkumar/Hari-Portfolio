import type { Metadata } from 'next'
import { education, period, roles } from '@/content/experience'
import { siteConfig } from '@/content/site'

export const metadata: Metadata = {
  title: 'Résumé',
  description:
    'Résumé of Hari K, AI engineer. B.Tech CSE at SRM, 2027. Internships at Xeno, TalbotIQ, Apollo Tyres and Tata Electronics.',
}

// Stub: renders the data unstyled. The résumé page builder replaces it.
export default function ResumePage() {
  return (
    <div className="wrap">
      <h1>{siteConfig.title}</h1>
      <p>
        <a href={siteConfig.resumePdf}>Download the PDF</a>
      </p>
      <h2>Experience</h2>
      <ul>
        {roles.map((r) => (
          <li key={r.org}>
            {r.org}, {r.role}, {period(r)}, {r.place}
          </li>
        ))}
      </ul>
      <h2>Education</h2>
      <p>
        {education.school}, {education.degree}, {period(education)}
      </p>
    </div>
  )
}
