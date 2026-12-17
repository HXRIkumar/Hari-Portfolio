import type { Metadata } from 'next'
import { buildMetadata } from '@/lib/seo/metadata'
import { ContactExperience } from '@/components/contact/ContactExperience'

export const metadata: Metadata = buildMetadata({
  title: 'Contact',
  description:
    'Start a conversation with Hari K about a software or AI role, a project, or his work. Prepare a personal email draft from his studio.',
  path: '/contact',
})

export default function ContactPage() {
  return <ContactExperience context="page" />
}
