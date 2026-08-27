import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo/metadata'
import { PageHero } from '@/components/ui/PageHero'
import { TerminalContact } from '@/components/contact/TerminalContact'

export const metadata: Metadata = buildMetadata({
  title: 'Contact',
  description:
    'Get in touch with Hari K — email, phone, GitHub, LinkedIn, and résumé. Open to roles and collaborations in agentic AI and product engineering.',
  path: '/contact',
})

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Let's build something that ships"
        intro={
          <p>
            The goal has never been building models for their own sake. It’s building AI that
            reasons, stays honest, and earns a place in real work. I’m open to roles and
            collaborations in agentic AI and product engineering.
          </p>
        }
      />
      <div className="page-container pb-32 pt-4">
        <TerminalContact />
      </div>
    </>
  )
}
