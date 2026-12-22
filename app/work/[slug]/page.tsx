import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { caseStudies, getCaseStudy } from '@/content/work'

interface Props {
  params: Promise<{ slug: string }>
}

// Unknown slugs get a real 404 status.
export const dynamicParams = false

export function generateStaticParams() {
  return caseStudies.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = getCaseStudy((await params).slug)
  return { title: study?.name }
}

export default async function CaseStudyPage({ params }: Props) {
  const study = getCaseStudy((await params).slug)
  if (!study) notFound()
  return (
    <>
      <h1>{study.name}</h1>
      <p>Placeholder for the case study.</p>
    </>
  )
}
