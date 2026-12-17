import type { Metadata, Viewport } from 'next'
import { HomePage } from '@/components/home/HomePage'
import { buildMetadata } from '@/lib/seo/metadata'
import { siteConfig } from '@/content/site'

export const metadata: Metadata = {
  ...buildMetadata({ description: siteConfig.description }),
  title: { absolute: siteConfig.title },
}

export const viewport: Viewport = { themeColor: '#090d18', colorScheme: 'dark' }

export default function Page() {
  return <HomePage />
}
