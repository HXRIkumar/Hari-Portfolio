import type { MetadataRoute } from 'next'
import { siteConfig } from '@/content/site'
import { projects } from '@/content/projects'

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ['', '/work', '/about', '/resume', ...projects.map(({ slug }) => `/work/${slug}`)]
  return routes.map((route) => ({
    url: `${siteConfig.url}${route}`,
    changeFrequency: 'monthly' as const,
    priority: route === '' ? 1 : 0.8,
  }))
}
