import type { Metadata } from 'next'
import { projects } from '@/content/projects'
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

        <section aria-labelledby="other-projects-title" className="mt-20">
          <div className="mb-6">
            <h2 id="other-projects-title" className="text-3xl font-bold text-fg">Open source and case studies</h2>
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
