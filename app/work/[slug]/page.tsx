import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getProject, projectSlugs } from '@/content/projects'
import { buildMetadata } from '@/lib/seo/metadata'
import { PageHero } from '@/components/ui/PageHero'
import { ProjectCaseStudy } from '@/components/sections/ProjectCaseStudy'
import { JsonLd } from '@/components/seo/JsonLd'
import { projectJsonLd, breadcrumbJsonLd } from '@/lib/seo/jsonld'
import { Chip } from '@/components/ui/Chip'

interface Params {
  params: Promise<{ slug: string }>
}

// Unknown slugs get a real 404 status; with streaming, notFound() alone sends 200.
export const dynamicParams = false

export function generateStaticParams() {
  return projectSlugs.map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) return buildMetadata({ title: 'Not found' })
  return buildMetadata({
    title: project.title,
    description: project.summary,
    path: `/work/${project.slug}`,
    // Share a case study and the card shows that project's own screenshot rather than
    // the generic site card. Skipped for a placeholder cover — a gradient tile with the
    // word "Placeholder" on it is worse than the site card.
    ...(project.cover.placeholder
      ? {}
      : { ogImage: project.cover.src, ogImageAlt: project.cover.alt }),
  })
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params
  const project = getProject(slug)
  if (!project) notFound()

  return (
    <>
      <JsonLd data={projectJsonLd(project)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Work', path: '/work' },
          { name: project.title, path: `/work/${project.slug}` },
        ])}
      />
      <PageHero
        eyebrow={`${project.year} · ${project.role}`}
        title={project.title}
        intro={<p>{project.tagline}</p>}
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Work', href: '/work' },
          { label: project.title, href: `/work/${project.slug}` },
        ]}
      >
        <div className="mt-5 flex flex-wrap gap-2">
          <Chip>{project.status}</Chip>
          <Chip>{project.category}</Chip>
        </div>
      </PageHero>
      <ProjectCaseStudy project={project} />
    </>
  )
}
