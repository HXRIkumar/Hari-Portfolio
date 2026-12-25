import { caseStudies, type CaseStudy, type WorkCard } from './case-studies'

/** Home order, set once here. Every id must be a case study with a `card`. */
export const featuredIds = ['switchboard', 'kist', 'talbotiq', 'rootline', 'loop', 'checkmate'] as const

/** The 3D story's cards: the first three featured projects. */
export const storyIds = ['switchboard', 'kist', 'talbotiq'] as const

export type FeaturedId = (typeof featuredIds)[number]

export type FeaturedStudy = CaseStudy & { card: WorkCard }

function resolve(ids: readonly FeaturedId[]): FeaturedStudy[] {
  return ids.map((id) => {
    const study = caseStudies.find((s) => s.id === id)
    if (!study?.card) throw new Error(`Featured case study "${id}" is missing or has no card`)
    return { ...study, card: study.card }
  })
}

export const featuredStudies = resolve(featuredIds)
export const storyStudies = resolve(storyIds)

/** Where "Read more" goes: Loop has its own richer project page; the rest have a case-study page. */
export function readMoreHref(study: CaseStudy) {
  const internal = study.links?.find((link) => link.href.startsWith('/'))
  return internal?.href ?? `/case-studies/${study.id}`
}
