import { BrainCircuit, Boxes, Workflow, FlaskConical, type LucideIcon } from 'lucide-react'
import { profile } from '@/content/profile'
import { Section } from '@/components/ui/Section'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { Reveal } from '@/components/motion/Reveal'

// explicit map keeps lucide tree-shakeable (no namespace import)
const focusIcons: Record<string, LucideIcon> = {
  BrainCircuit,
  Boxes,
  Workflow,
  FlaskConical,
}

export function About() {
  return (
    <Section
      id="about"
      eyebrow="About"
      title="Engineer at the seam of ML and product"
      intro={
        <p className="text-lg leading-relaxed">{profile.shortBio}</p>
      }
    >
      <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        {/* narrative */}
        <div className="space-y-5">
          {profile.longBio.map((para, i) => (
            <Reveal key={i} delay={i * 60}>
              <p className="text-balance leading-relaxed text-fg-muted">{para}</p>
            </Reveal>
          ))}

          <Reveal delay={profile.longBio.length * 60}>
            <Card className="mt-2 border-accent/25">
              <p className="label-mono mb-2 text-accent">Currently</p>
              <p className="leading-relaxed text-fg">{profile.currentWork}</p>
            </Card>
          </Reveal>
        </div>

        {/* focus areas + interests */}
        <div className="space-y-8">
          <ul className="grid gap-4 sm:grid-cols-2">
            {profile.focusAreas.map((area, i) => {
              const Icon = focusIcons[area.icon] ?? Boxes
              return (
                <Reveal as="li" key={area.title} delay={i * 70}>
                  <Card className="h-full">
                    <Icon size={20} aria-hidden className="mb-3 text-fg" />
                    <h3 className="text-base font-semibold text-fg">{area.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-fg-subtle">
                      {area.description}
                    </p>
                  </Card>
                </Reveal>
              )
            })}
          </ul>

          <div>
            <p className="label-mono mb-3">Interests</p>
            <ul className="flex flex-wrap gap-2">
              {profile.interests.map((interest) => (
                <li key={interest}>
                  <Chip>{interest}</Chip>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  )
}
