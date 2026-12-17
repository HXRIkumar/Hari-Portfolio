import type { Metadata, Viewport } from 'next'
import { StudioExperience } from '@/components/studio/StudioExperience'
import { buildMetadata } from '@/lib/seo/metadata'
import { projects } from '@/content/projects'

export const metadata: Metadata = {
  ...buildMetadata({
    title: 'The Studio',
    description: 'Enter Hari K’s 3D office and explore projects, ideas and experience in a MacBook workspace.',
    path: '/workspace',
  }),
  robots: { index: false, follow: true },
}

export const viewport: Viewport = { themeColor: '#edf1f5', colorScheme: 'light' }

export default function WorkspacePage() {
  return <StudioExperience projectCount={projects.length} />
}
