import { getProject } from './projects'
import { siteConfig } from './site'
import type { SourceRef } from './types'

/** One result under the hero. Figure, baseline and source come from the project, so the hero and the case study always agree. */
export interface HeroResult {
  href: string
  name: string
  kind: string
  figure: string
  label: string
  baseline: string
  source: SourceRef
}

export const heroMeta = {
  place: siteConfig.location,
  school: 'B.Tech Computer Science, SRM, 2027',
  open: 'Open to full-time AI engineering roles',
}

export const heroLead = 'I build LLM agents, and I fine-tune open models for them.'

export const heroLinks = [
  { label: 'Selected work', href: '#work' },
  { label: 'Résumé', href: '/resume' },
  { label: 'GitHub', href: siteConfig.github },
  { label: 'Email', href: `mailto:${siteConfig.email}` },
]

function result(slug: string, kind: string, label: string): HeroResult {
  const project = getProject(slug)
  if (!project) throw new Error(`Hero result points at a missing project: ${slug}`)
  const { figure, baseline, source } = project.evidence
  return { href: `/work/${slug}`, name: project.name, kind, figure, label, baseline, source }
}

export const heroResults: HeroResult[] = [
  result('switchboard', 'Support agent', 'of 100 unseen customer-support tasks solved (τ²-bench)'),
  result('loopwise', 'Campaign agent', 'numbers in 126 live answers without a source'),
  result('knowing-when-to-look', 'CVE ranking', 'of the CVEs later exploited were in its top\u00a05% on day one'),
]
