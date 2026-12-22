/** Case studies, in the order the site lists them. */
export const caseStudies = [
  { slug: 'switchboard', name: 'Switchboard' },
  { slug: 'loopwise', name: 'Loopwise' },
  { slug: 'agentproof', name: 'AgentProof' },
  { slug: 'knowing-when-to-look', name: 'Knowing When to Look' },
  { slug: 'rootline', name: 'Rootline' },
  { slug: 'kist', name: 'Kist' },
] as const

export function getCaseStudy(slug: string) {
  return caseStudies.find((study) => study.slug === slug)
}
