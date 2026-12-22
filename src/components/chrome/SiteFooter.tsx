import Link from 'next/link'
import { profile } from '@/content/profile'
import { navSections, RESUME_URL } from '@/content/site'

export function SiteFooter() {
  const { email, github, linkedin } = profile.social
  return (
    <footer className="page-container site-footer">
      <nav aria-label="Footer">
        {navSections.map((s) => <Link key={s.id} href={s.href}>{s.label}</Link>)}
        <a href={RESUME_URL}>Résumé</a>
        <a href={`mailto:${email}`}>Email</a>
        <a href={linkedin} target="_blank" rel="noopener noreferrer">LinkedIn<span className="sr-only"> (opens in a new tab)</span></a>
        <a href={github} target="_blank" rel="noopener noreferrer">GitHub<span className="sr-only"> (opens in a new tab)</span></a>
      </nav>
      <p>
        © {new Date().getFullYear()} {profile.name}. The 3D scene is modelled in Blender and runs on three.js.
        Visits are counted with privacy-friendly analytics.
      </p>
    </footer>
  )
}
