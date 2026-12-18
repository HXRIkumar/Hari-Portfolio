import type { MetadataRoute } from 'next'
import { siteConfig } from '@/content/site'
import { projectSlugs } from '@/content/projects'
import { caseStudies } from '@/content/case-studies'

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

  // Loop's case study is its project page; the others have their own.
  const caseRoutes = caseStudies
    .filter((study) => !study.links?.some((link) => link.href.startsWith('/')))
    .map((study) => ({
      url: `${base}/case-studies/${study.id}`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))

  return [...staticRoutes, ...projectRoutes, ...caseRoutes]
}
