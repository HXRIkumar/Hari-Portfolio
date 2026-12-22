import { siteConfig } from '@/content/site'
import type { Project } from '@/content/types'

const personId = `${siteConfig.url}/#person`
const websiteId = `${siteConfig.url}/#website`

export function personJsonLd() {
  return {
    '@type': 'Person',
    '@id': personId,
    name: siteConfig.name,
    jobTitle: siteConfig.jobTitle,
    url: siteConfig.url,
    sameAs: [siteConfig.github, siteConfig.linkedin],
    address: { '@type': 'PostalAddress', addressLocality: 'Chennai', addressCountry: 'IN' },
  }
}

export function websiteJsonLd() {
  return {
    '@type': 'WebSite',
    '@id': websiteId,
    name: siteConfig.title,
    description: siteConfig.description,
    url: siteConfig.url,
    inLanguage: 'en',
    author: { '@id': personId },
  }
}

export function projectJsonLd(project: Project) {
  return {
    '@type': 'SoftwareSourceCode',
    name: project.name,
    description: project.seo.description,
    url: `${siteConfig.url}/work/${project.slug}`,
    codeRepository: project.repoUrl,
    author: { '@type': 'Person', '@id': personId, name: siteConfig.name, url: siteConfig.url },
  }
}
