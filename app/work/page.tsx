import type { Metadata } from 'next'
import { projects } from '@/content/projects'
import { TextLink } from '@/components/ui/TextLink'

export const metadata: Metadata = {
  title: 'Work',
  description:
    'Six AI projects with their results: a support agent, a campaign agent, cited answers, CVE ranking, an incident agent and a Hinglish voice agent.',
}

// Stub: renders the data unstyled. The work page builder replaces it.
export default function WorkPage() {
  return (
    <div className="wrap">
      <h1>Work</h1>
      <ol>
        {projects.map((p) => (
          <li key={p.slug}>
            <h2>
              <TextLink href={`/work/${p.slug}`}>{p.name}</TextLink>
            </h2>
            <p>{p.line}</p>
            <p>
              {p.evidence.figure} {p.evidence.claim}. vs {p.evidence.baseline} · {p.evidence.sample}
            </p>
            <p>
              src <a href={p.evidence.source.href}>{p.evidence.source.label}</a>
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}
