import { profile } from '@/content/profile'
import { siteConfig } from '@/content/site'
import type { Project } from '@/types/content'

/** JSON-LD builders fed by the same content layer (no duplicated truth). */

export function personJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: siteConfig.url,
    jobTitle: profile.roles[0],
    description: profile.shortBio,
    email: `mailto:${profile.social.email}`,
    telephone: profile.social.phone,
    knowsAbout: [
      'Agentic AI',
      'LLM Orchestration',
      'LangGraph',
      'AI Engineering',
      'Retrieval-Augmented Generation',
      'Human-in-the-loop AI',
      'Software Engineering',
    ],
    sameAs: [profile.social.github, profile.social.linkedin],
  }
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    author: { '@type': 'Person', name: profile.name },
  }
}

export function projectJsonLd(project: Project) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    headline: project.tagline,
    description: project.summary,
    url: new URL(`/work/${project.slug}`, siteConfig.url).toString(),
    dateCreated: project.year,
    keywords: project.stack.join(', '),
    author: { '@type': 'Person', name: profile.name },
  }
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: new URL(item.path, siteConfig.url).toString(),
    })),
  }
}
