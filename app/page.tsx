import { EvalMatrix } from '@/components/hero/EvalMatrix'
import { about } from '@/content/about'
import { period, roles } from '@/content/experience'
import { contributions, mentions } from '@/content/more'
import { projects } from '@/content/projects'
import { siteConfig } from '@/content/site'
import { TextLink } from '@/components/ui/TextLink'

// Stub: renders the data unstyled. The home page builder replaces it.
export default function HomePage() {
  return (
    <div className="wrap">
      <h1>{siteConfig.title}</h1>
      <EvalMatrix />
      <h2>Selected work</h2>
      <ol>
        {projects.map((p) => (
          <li key={p.slug}>
            <TextLink href={`/work/${p.slug}`}>{p.name}</TextLink>. {p.line} {p.evidence.figure} {p.evidence.claim}, vs{' '}
            {p.evidence.baseline}.
          </li>
        ))}
      </ol>
      <h2>More projects</h2>
      <ul>
        {mentions.map((m) => (
          <li key={m.name}>
            <a href={m.href}>{m.name}</a>. {m.line}
          </li>
        ))}
      </ul>
      <h2>Open source</h2>
      <ul>
        {contributions.map((c) => (
          <li key={c.href}>
            <a href={c.href}>{c.repo}</a>. {c.what} {c.state}.
          </li>
        ))}
      </ul>
      <h2>Experience</h2>
      <ul>
        {roles.map((r) => (
          <li key={r.org}>
            {r.org}, {r.role}, {period(r)}
          </li>
        ))}
      </ul>
      <h2>About</h2>
      {about.intro.map((t) => (
        <p key={t}>{t}</p>
      ))}
      <h2>Contact</h2>
      <p>
        <a href={`mailto:${siteConfig.email}`}>Email me</a>
      </p>
    </div>
  )
}
