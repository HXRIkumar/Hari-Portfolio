import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { projects } from '@/content/projects'
import { caseStudies } from '@/content/case-studies'
import { buildMetadata } from '@/lib/seo/metadata'
import { PageHero } from '@/components/ui/PageHero'
import { ProjectCard } from '@/components/sections/ProjectCard'
import { Reveal } from '@/components/motion/Reveal'

export const metadata: Metadata = buildMetadata({
  title: 'Work',
  description:
    'Every project by Hari K, AI engineer: LLM agents, retrieval, evals, computer vision and the backends behind them, with live demos and source.',
  path: '/work',
})

/** Studies without a page of their own under /work. */
const studies = caseStudies.filter((study) => !study.links?.some((link) => link.href.startsWith('/')))

export default function WorkPage() {
  const live = projects.filter((project) => project.status === 'Live')
  const other = projects.filter((project) => project.status !== 'Live')

  return (
    <>
      <PageHero
        title="All projects"
        intro={
          <p>
            Things you can open and use come first. Each page covers how it was built, what I got
            wrong, how it was tested and where it stops working.
          </p>
        }
      />
      <div className="page-container pb-24 pt-4">
        <section aria-labelledby="live-projects-title">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="live-projects-title" className="text-3xl font-bold text-fg">Live now</h2>
            </div>
          </div>
          <ul className="grid gap-6 lg:grid-cols-2">
            {live.map((project, i) => (
              <Reveal as="li" key={project.slug} delay={i * 70}>
                <ProjectCard project={project} priority={i === 0} />
              </Reveal>
            ))}
          </ul>
        </section>

        <section aria-labelledby="case-studies-title" className="mt-20">
          <h2 id="case-studies-title" className="mb-6 text-3xl font-bold text-fg">Case studies</h2>
          <ul className="grid gap-x-16 gap-y-8 lg:grid-cols-2">
            {studies.map((study) => (
              <li key={study.id}>
                <h3 className="text-2xl font-bold leading-tight text-fg">
                  <Link href={`/case-studies/${study.id}`} className="underline decoration-accent/60 underline-offset-4 hover:decoration-current">
                    {study.title} <ArrowRight size={18} aria-hidden className="inline" />
                  </Link>
                </h3>
                <p className="mt-2 text-fg-muted">{study.summary}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="other-projects-title" className="mt-20">
          <div className="mb-6">
            <h2 id="other-projects-title" className="text-3xl font-bold text-fg">Open source</h2>
          </div>
          <ul className="grid gap-6 lg:grid-cols-2">
          {other.map((project, i) => (
            <Reveal as="li" key={project.slug} delay={i * 70}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
          </ul>
        </section>
      </div>
    </>
  )
}
