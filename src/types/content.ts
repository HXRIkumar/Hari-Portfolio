/**
 * Domain types — the schema the content layer (src/content/*) must satisfy.
 * Single source of truth feeding SSG pages, the workspace UI, the AI retriever,
 * and JSON-LD. No `any`. See docs/project-structure.md.
 */

export interface SocialLinks {
  github: string
  linkedin: string
  email: string
  phone: string
  resumeUrl: string
}

export interface FocusArea {
  title: string
  description: string
  /** lucide-react icon name, resolved at render time */
  icon: string
}

export interface Profile {
  name: string
  initials: string
  /** rotating roles in the hero (NOT a typewriter) */
  roles: string[]
  tagline: string
  location: string
  social: SocialLinks
  shortBio: string
  longBio: string[]
  focusAreas: FocusArea[]
  /** compact "Current Focus" list for the editorial About */
  currentFocus: string[]
  /** compact "Selected Technologies" row for the editorial About */
  selectedTech: string[]
  /** small open-source credential surfaced in About */
  openSource?: { label: string; description: string; href: string }
  interests: string[]
  currentWork: string
}

export type ProjectCategory = 'product' | 'tooling' | 'ai' | 'research'

export interface Outcome {
  label: string
  value: string
}

export interface Challenge {
  title: string
  problem: string
  solution: string
}

export interface MediaAsset {
  src: string
  alt: string
  /** true when this is a stand-in asset, surfaced with a visible badge */
  placeholder?: boolean
  width?: number
  height?: number
}

export interface ProjectLink {
  label: string
  href: string
}

export interface Project {
  slug: string
  title: string
  tagline: string
  year: string
  role: string
  category: ProjectCategory
  /** featured projects surface on the index hero row */
  featured: boolean
  summary: string
  /** richer overview paragraph (optional) shown above problem/approach */
  description?: string
  problem: string
  solution: string
  challenges: Challenge[]
  outcomes: Outcome[]
  stack: string[]
  cover: MediaAsset
  gallery: MediaAsset[]
  links: ProjectLink[]
  /** optional case-study accent (rare, controlled splash of brand color) */
  accent?: string
}

export type ResearchKind = 'experiment' | 'paper' | 'exploration' | 'study'

export interface ResearchItem {
  slug: string
  title: string
  kind: ResearchKind
  period: string
  summary: string
  tags: string[]
  takeaways: string[]
  link?: ProjectLink
}

export interface JourneyStage {
  year: string
  title: string
  body: string
  highlights: string[]
}
