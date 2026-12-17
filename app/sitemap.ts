import type { MetadataRoute } from 'next'
import { siteConfig } from '@/content/site'
import { projectSlugs } from '@/content/projects'

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url
  const now = new Date()

  const staticRoutes = ['', '/work', '/contact', '/demo/contentops'].map(
    (route) => ({
      url: `${base}${route}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: route === '' ? 1 : 0.8,
    }),
  )

  const projectRoutes = projectSlugs.map((slug) => ({
    url: `${base}/work/${slug}`,
    lastModified: now,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }))

  return [...staticRoutes, ...projectRoutes]
}
