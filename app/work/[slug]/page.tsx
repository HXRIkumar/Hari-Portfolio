import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getProject, projects } from '@/content/projects'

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

export default async function CaseStudyPage({ params }: Props) {
  const project = getProject((await params).slug)
  if (!project) notFound()
  return (
    <>
      <h1>{project.name}</h1>
      <p>Placeholder for the case study.</p>
    </>
  )
}
