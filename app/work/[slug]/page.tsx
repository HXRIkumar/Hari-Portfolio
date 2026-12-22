import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getProject, projects } from '@/content/projects'
import { TextLink } from '@/components/ui/TextLink'

interface Props {
  params: Promise<{ slug: string }>
}

// Unknown slugs get a real 404 status.
export const dynamicParams = false

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug)
  if (!project) return {}
  return { title: project.seo.title, description: project.seo.description }
}

// Stub: renders the data unstyled. The case-study builder replaces it.
export default async function CaseStudyPage({ params }: Props) {
  const project = getProject((await params).slug)
  if (!project) notFound()
  const sections = [
    ['The problem', project.problem],
    ['What I built', project.built],
    ['How I measured it', project.measured],
  ] as const
  return (
    <article className="wrap">
      <p>
        <TextLink href="/work">All work</TextLink>
      </p>
      <h1>{project.name}</h1>
      <p>{project.summary}</p>
      <dl>
        {project.meta.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.href ? <a href={m.href}>{m.value}</a> : m.value}</dd>
          </div>
        ))}
      </dl>
      {sections.map(([title, paragraphs]) => (
        <section key={title}>
          <h2>{title}</h2>
          {paragraphs.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </section>
      ))}
      <h2>Result</h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Measure</th>
            <th scope="col">Result</th>
            <th scope="col">Baseline</th>
            <th scope="col">Source file</th>
          </tr>
        </thead>
        <tbody>
          {project.results.map((r) => (
            <tr key={r.measure}>
              <td>{r.measure}</td>
              <td>{r.result}</td>
              <td>{r.baseline}</td>
              <td>
                <a href={r.source.href}>{r.source.label}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {project.resultNote && <p>{project.resultNote}</p>}
      <h2>What comes next</h2>
      {project.notDone.map((t) => (
        <p key={t}>{t}</p>
      ))}
    </article>
  )
}
