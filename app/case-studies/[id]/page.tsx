import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import { caseStudies } from '@/content/case-studies'
import { buildMetadata } from '@/lib/seo/metadata'
import { PageHero } from '@/components/ui/PageHero'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumbJsonLd } from '@/lib/seo/jsonld'
import { CaseStudyBody, statusTone } from '@/components/home/CaseStudy'

interface Params {
  params: Promise<{ id: string }>
}

/** Loop has its own, richer project page; the others live here. */
const studies = caseStudies.filter((study) => !study.links?.some((link) => link.href.startsWith('/')))

// Unknown ids get a real 404 status; with streaming, notFound() alone sends 200.
export const dynamicParams = false

export function generateStaticParams() {
  return studies.map((study) => ({ id: study.id }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params
  const study = studies.find((s) => s.id === id)
  if (!study) return buildMetadata({ title: 'Not found' })
  // Keep the full title (plus " — Hari K") within a search result's ~65 characters.
  const full = `${study.title} · ${study.org}`
  const title = full.length <= 56 ? full : study.title
  return buildMetadata({ title, description: study.summary, path: `/case-studies/${study.id}` })
}

export default async function CaseStudyPage({ params }: Params) {
  const { id } = await params
  const index = studies.findIndex((s) => s.id === id)
  if (index < 0) notFound()
  const study = studies[index]
  const next = studies[(index + 1) % studies.length]
  const path = `/case-studies/${study.id}`

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Work', path: '/#work' }, { name: study.title, path }])} />
      <PageHero
        eyebrow={study.org}
        title={study.title}
        intro={<p>{study.summary}</p>}
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Work', href: '/#work' },
          { label: study.org, href: path },
        ]}
      >
        <p className="mt-4 font-mono text-xs text-fg-subtle">{study.meta}</p>
        <p className="status" data-tone={statusTone(study.status)}>
          <span aria-hidden className="status__dot" />
          {study.status}
        </p>
      </PageHero>
      <div className="page-container pb-24">
        <ul className="work__metrics case-page__metrics" aria-label="Results">
          {study.metrics.map((metric) => (
            <li key={metric.value + metric.label}>
              <span className="work__value">{metric.value}</span>
              <span className="work__label">{metric.label}</span>
            </li>
          ))}
        </ul>
        <div className="case-page__body">
          <CaseStudyBody study={study} />
        </div>
        <nav className="case-page__nav" aria-label="More case studies">
          <Link href="/#work"><ArrowLeft size={15} aria-hidden /> All selected work</Link>
          <Link href={`/case-studies/${next.id}`}>Next: {next.org} <ArrowRight size={15} aria-hidden /></Link>
          {study.links?.filter((link) => link.href.startsWith('http')).map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">
              {link.label} <ArrowUpRight size={14} aria-hidden /><span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </nav>
      </div>
    </>
  )
}
