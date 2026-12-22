import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProject, projects } from '@/content/projects'
import { Arrow } from '@/components/ui/Arrow'
import { TextLink } from '@/components/ui/TextLink'
import { ConversationFigure } from '@/components/case/ConversationFigure'
import { EvidenceTable } from '@/components/case/EvidenceTable'
import { JsonLd } from '@/components/seo/JsonLd'
import { pageMetadata } from '@/lib/seo/metadata'
import { projectJsonLd } from '@/lib/seo/jsonld'
import s from './page.module.css'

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
  return pageMetadata({ ...project.seo, path: `/work/${project.slug}` })
}

export default async function CaseStudyPage({ params }: Props) {
  const project = getProject((await params).slug)
  if (!project) notFound()
  const { evidence } = project
  const index = projects.indexOf(project)
  const prev = projects[(index - 1 + projects.length) % projects.length]
  const next = projects[(index + 1) % projects.length]

  const prose = [
    ['problem', 'The problem', project.problem],
    ['built', 'What I built', project.built],
    ['measured', 'How I measured it', project.measured],
  ] as const

  return (
    <article className={`wrap ${s.page}`}>
      <JsonLd data={projectJsonLd(project)} />
      <header className={s.head}>
        <Link href="/work" className={s.back}>
          <Arrow direction="left" className={s.backArrow} />
          All work
        </Link>
        <h1 className={s.title}>{project.name}</h1>
        <div className={`grid ${s.intro}`}>
          <p className={`lead ${s.summary}`}>{project.summary}</p>
          <div className={s.headline}>
            <p className={s.claim}>
              <span className={`figure ${s.figure}`}>{evidence.figure}</span> {evidence.claim}
            </p>
            <p className={`soft ${s.against}`}>
              vs {evidence.baseline} · {evidence.sample}
            </p>
            <p className="mono soft">
              src <TextLink href={evidence.source.href}>{evidence.source.label}</TextLink>
            </p>
          </div>
        </div>
      </header>

      <div className={`grid ${s.body}`}>
        <aside className={s.side} aria-label="Project details">
          <dl className={s.meta}>
            {project.meta.map((m) => (
              <div key={m.label} className={s.metaRow}>
                <dt className="label">{m.label}</dt>
                <dd>
                  {m.href ? (
                    <TextLink href={m.href} arrow="up-right">
                      {m.value}
                    </TextLink>
                  ) : (
                    m.value
                  )}
                </dd>
              </div>
            ))}
            <div className={s.metaRow}>
              <dt className="label">Tags</dt>
              <dd>
                <ul className={`tags ${s.tags}`}>
                  {project.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        </aside>

        <div className={s.article}>
          {prose.map(([id, title, paragraphs]) => (
            <section key={id} className={s.section} aria-labelledby={id}>
              <h2 id={id} className={s.h2}>
                {title}
              </h2>
              <div className={s.prose}>
                {paragraphs.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
              {id === 'built' && project.conversation ? (
                <ConversationFigure conversation={project.conversation} />
              ) : null}
            </section>
          ))}

          <section className={s.section} aria-labelledby="result">
            <h2 id="result" className={s.h2}>
              Result
            </h2>
            <EvidenceTable name={project.name} rows={project.results} />
            {project.resultNote ? <p className={s.note}>{project.resultNote}</p> : null}
          </section>

          <section className={s.section} aria-labelledby="comes-next">
            <h2 id="comes-next" className={s.h2}>
              What comes next
            </h2>
            <div className={s.prose}>
              {project.notDone.map((t) => (
                <p key={t}>{t}</p>
              ))}
            </div>
          </section>
        </div>
      </div>

      <nav className={s.pager} aria-label="More case studies">
        <Link href={`/work/${prev.slug}`} className={s.pagerLink}>
          <span className="label">Previous</span>
          <span className={s.pagerName}>
            <Arrow direction="left" className={s.pagerArrow} />
            {prev.name}
          </span>
        </Link>
        <Link href={`/work/${next.slug}`} className={`${s.pagerLink} ${s.pagerNext}`}>
          <span className="label">Next</span>
          <span className={s.pagerName}>
            {next.name}
            <Arrow direction="right" className={s.pagerArrow} />
          </span>
        </Link>
      </nav>
    </article>
  )
}
