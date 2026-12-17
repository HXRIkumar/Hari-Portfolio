import type { Metadata } from 'next'
import { projects } from '@/content/projects'
import { buildMetadata } from '@/lib/seo/metadata'
import { PageHero } from '@/components/ui/PageHero'
import { ProjectCard } from '@/components/sections/ProjectCard'
import { Reveal } from '@/components/motion/Reveal'

export const metadata: Metadata = buildMetadata({
  title: 'Work',
  description:
    'Live products and engineering case studies by Hari K across realtime systems, full-stack applications, AI, integrations and reliable backends.',
  path: '/work',
})

export default function WorkPage() {
  const live = projects.filter((project) => project.status === 'Live')
  const other = projects.filter((project) => project.status !== 'Live')

  return (
    <>
      <PageHero
        eyebrow="Work"
        title="Working products first. Claims with receipts."
        intro={
          <p>
            Start with the live products, then inspect the architecture, hard decisions,
            verification and limits behind each build. GitHub is supporting evidence, not the experience.
          </p>
        }
      />
      <div className="page-container pb-24 pt-4">
        <section aria-labelledby="live-projects-title">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
            <div>
              <p className="label-mono">Publicly reachable</p>
              <h2 id="live-projects-title" className="mt-2 text-2xl font-semibold text-fg">Live products</h2>
            </div>
            <p className="max-w-lg text-sm leading-relaxed text-fg-muted">
              Verified links, with demo-data and hosting limits stated inside the case study.
            </p>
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
          <div className="mb-6 border-b border-border pb-5">
            <p className="label-mono">Additional proof</p>
            <h2 id="other-projects-title" className="mt-2 text-2xl font-semibold text-fg">Open source, demos and case studies</h2>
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
