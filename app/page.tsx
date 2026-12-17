import type { Metadata, Viewport } from 'next'
import { StudioExperience } from '@/components/studio/StudioExperience'
import { buildMetadata } from '@/lib/seo/metadata'
import { projects } from '@/content/projects'

export const metadata: Metadata = {
  ...buildMetadata({
    description: 'Step into Hari K’s studio. Explore software, AI systems and experiments through an interactive MacBook workspace.',
  }),
  title: { absolute: 'Hari K — Software Developer & AI Engineer' },
}

export const viewport: Viewport = { themeColor: '#edf1f5', colorScheme: 'light' }

export default function HomePage() {
  return <StudioExperience projectCount={projects.length} />
}
