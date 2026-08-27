import type { Metadata } from 'next'
import { projects } from '@/content/projects'
import { buildMetadata } from '@/lib/seo/metadata'
import { PageHero } from '@/components/ui/PageHero'
import { ProjectCard } from '@/components/sections/ProjectCard'
import { Reveal } from '@/components/motion/Reveal'

export const metadata: Metadata = buildMetadata({
  title: 'Work',
  description:
    'Agentic-AI case studies by Hari K — LLM orchestration, grounding, and human-in-the-loop: Loop (AI marketing co-pilot), TalentGraph AI, AURA, and RetailIQ.',
  path: '/work',
})

export default function WorkPage() {
  return (
    <>
      <PageHero
        eyebrow="Work"
        title="Things I've designed, built, and shipped"
        intro={
          <p>
            Each project is a case study — the problem, the build, the hard parts, and what
            came out the other side.
          </p>
        }
      />
      <div className="page-container pb-24 pt-8">
        <h2 className="sr-only">All projects</h2>
        <ul className="grid gap-6 sm:grid-cols-2">
          {projects.map((project, i) => (
            <Reveal as="li" key={project.slug} delay={i * 70}>
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </ul>
      </div>
    </>
  )
}
