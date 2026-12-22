import type { MetadataRoute } from 'next'
import { siteConfig } from '@/content/site'
import { caseStudies } from '@/content/work'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/work', '/about', '/resume', ...caseStudies.map(({ slug }) => `/work/${slug}`)]
  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    changeFrequency: 'monthly' as const,
    priority: route === '' ? 1 : 0.8,
  }))
}
