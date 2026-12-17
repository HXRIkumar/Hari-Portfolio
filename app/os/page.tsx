import type { Metadata, Viewport } from 'next'
import { StudioExperience } from '@/components/studio/StudioExperience'
import { buildMetadata } from '@/lib/seo/metadata'
import { projects } from '@/content/projects'

export const metadata: Metadata = {
  ...buildMetadata({
    title: 'Hari OS',
    description: 'Open Hari K’s interactive desktop to explore projects, experience, notes and ways to get in touch.',
    path: '/os',
  }),
  robots: { index: false, follow: true },
}

export const viewport: Viewport = { themeColor: '#edf1f5', colorScheme: 'light' }

export default function DesktopPage() {
  return <StudioExperience initialDesktop projectCount={projects.length} />
}
