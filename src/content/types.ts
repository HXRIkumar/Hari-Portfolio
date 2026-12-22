/** Shapes for every content file under src/content. */

/** A file on GitHub at a pinned commit. label is the path shown in mono. */
export interface SourceRef {
  label: string
  href: string
}

/** The headline number for a work row: figure, what it counts, and against what. */
export interface Evidence {
  /** Set large in the sans with tabular figures, e.g. "83.2%". */
  figure: string
  /** Follows the figure, e.g. "of tasks solved". */
  claim: string
  /** Shown as "vs <baseline>". */
  baseline: string
  /** Sample size, runs and interval, shown after the baseline. */
  sample: string
  source: SourceRef
}

/** One row of a case study's evidence table: Measure | Result | Baseline | Source file. */
export interface ResultRow {
  measure: string
  result: string
  baseline?: string
  source: SourceRef
}

/** One line of the case-study sidebar. */
export interface MetaItem {
  label: string
  value: string
  href?: string
}

/** A recorded conversation, side by side with another on the same task. */
export interface Transcript {
  name: string
  turns: { role: 'Customer' | 'Agent' | 'Tool' | 'Held back' | 'Speed test'; text: string }[]
  end: string
}

/** Two recorded runs of one task, shown in "What I built". */
export interface Conversation {
  title: string
  opener: string
  runs: [Transcript, Transcript]
  caption: string
  source: SourceRef
}

export type ProjectStatus = 'Public repo' | 'Live demo'

export interface Project {
  slug: string
  name: string
  /** Shown after the name, e.g. "with Conduit". */
  aka?: string
  /** One sentence for the work row. */
  line: string
  /** One sentence under the case-study h1. */
  summary: string
  tags: string[]
  status: ProjectStatus
  repoUrl: string
  liveUrl?: string
  evidence: Evidence
  meta: MetaItem[]
  /** Case-study sections, one string per paragraph. */
  problem: string[]
  built: string[]
  conversation?: Conversation
  measured: string[]
  results: ResultRow[]
  /** A sentence under the evidence table. */
  resultNote?: string
  notDone: string[]
  seo: { title: string; description: string }
}

/** A project that gets one line on the home and work pages, not a case study. */
export interface Mention {
  name: string
  line: string
  href: string
}

/** An upstream pull request, with its exact public state. */
export interface Contribution {
  project: string
  repo: string
  title: string
  href: string
  /** Exact state. Never "merged" unless GitHub says so. */
  state: string
  what: string
  proof: string
}

export interface Role {
  org: string
  role: string
  /** e.g. "Jul 2026". */
  start: string
  end: string
  place: string
  /** One line for the home page. */
  summary: string
  /** Full entries for /about and /resume. Numbers only if the résumé has them. */
  points: string[]
}

export interface Education {
  school: string
  degree: string
  start: string
  end: string
  place: string
}
