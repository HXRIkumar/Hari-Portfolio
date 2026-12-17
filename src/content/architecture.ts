import type { MediaAsset } from '@/types/content'

/**
 * DRAFT per-project architecture diagrams.
 *
 * ┌────────────────────────────────────────────────────────────────────────────┐
 * │  OFF BY DEFAULT. DO NOT FLIP THIS WITHOUT THE OWNER CHECKING EACH DIAGRAM. │
 * └────────────────────────────────────────────────────────────────────────────┘
 *
 * The four SVGs in `public/images/projects/<slug>/architecture-draft.svg` were
 * generated (`node scripts/diagrams/build.mjs`) from **the prose in
 * `src/content/projects.ts` and nothing else** — every box and every line of box
 * text traces to a quoted sentence, recorded in the `source` field of each spec in
 * that script. No service, datastore or model appears in a diagram unless the prose
 * named it.
 *
 * That still is not enough to publish. Prose is a summary, not a specification: it
 * omits components, it compresses several steps into one clause, and it says nothing
 * about which parts are adjacent in the real deployment. A diagram is read as a
 * factual claim about a system a reader cannot see — so a wrong one is worse than
 * the honest placeholder it would replace, especially on a site whose whole job is
 * to be trusted by someone deciding whether to hire its owner.
 *
 * To enable: the owner checks each diagram against the real system, corrects the
 * specs in `scripts/diagrams/build.mjs`, re-runs it, drops `draft: true` below, and
 * flips this flag. Until then those case studies omit the architecture section.
 */
export const ARCHITECTURE_DIAGRAMS_ENABLED: boolean = false

export interface ArchitectureDiagram extends MediaAsset {
  /** true while the diagram is derived from prose and unverified by the owner. */
  draft: boolean
}

/**
 * Alt text mirrors each SVG's own `<desc>`, so the accessible description is the
 * same whether the file is read inline or opened on its own.
 */
const diagrams: Record<string, ArchitectureDiagram> = {
  'loop-ai-marketing-copilot': {
    src: '/images/projects/loop-ai-marketing-copilot/architecture-draft.svg',
    alt: 'Draft architecture diagram for Loop. Live data feeds a sequential-tool-call agent that writes a PROPOSED campaign; a human approves it; a queue and bounded-concurrency worker deliver it, emitting out-of-order lifecycle events reconciled by a state machine; last-touch attribution feeds a confidence-aware learning model, which loops back to ground the next proposal.',
    width: 1600,
    height: 700,
    draft: true,
  },
  'talentgraph-ai': {
    src: '/images/projects/talentgraph-ai/architecture-draft.svg',
    alt: 'Draft architecture diagram for TalentGraph AI. A résumé enters a content-sufficiency gate that short-circuits blank, unreadable or non-résumé input to a zero-skill zero-score state. Passing input goes to evidence-grounded extraction, then an embedding-based skill graph and trajectory prediction, then explainable scoring built from explicit weighted sums with a fairness check.',
    width: 1600,
    height: 700,
    draft: true,
  },
  'aura-agentic-preprocessor': {
    src: '/images/projects/aura-agentic-preprocessor/architecture-draft.svg',
    alt: 'Draft architecture diagram for AURA. A raw dataset passes through a sanitizer that strips raw rows and emits statistical metadata only — types, missing counts, distributions and PII flags. Only that metadata crosses the privacy firewall to a LangGraph controller running an observe, reason, act loop bounded by a hard fifteen-action limit, which sequences atomic preprocessing tools until the dataset validates as ML-ready.',
    width: 1600,
    height: 700,
    draft: true,
  },
  retailiq: {
    src: '/images/projects/retailiq/architecture-draft.svg',
    alt: 'Draft architecture diagram for RetailIQ. Transactions are turned into RFM quintile segments; a server-only generation path grounded in live segment statistics is hardened with rate limiting, strict Zod validation, prompt-injection mitigation and output screening, with the API key never in model context; flagged drafts are discarded for vetted templates, and every computed figure carries a provenance line.',
    width: 1600,
    height: 700,
    draft: true,
  },
}

/**
 * The diagram to render for a case study, or `undefined` to omit that section.
 * Returns `undefined` for every slug while the flag is off — that is the point.
 */
export function getArchitectureDiagram(slug: string): ArchitectureDiagram | undefined {
  if (slug === 'pulsepoll') return {
    src: '/images/projects/pulsepoll/architecture.svg',
    alt: 'PulsePoll durable-first architecture: React sends a vote to Go, MongoDB commits the ballot, version and outbox event, then a relay applies a snapshot to Redis for WebSocket fan-out and reconnect repair.',
    width: 1600,
    height: 900,
    draft: false,
  }
  // This new diagram is checked against the implementation and n8n integration tests.
  // It does not enable the older prose-derived draft diagrams.
  if (slug === 'contentops-n8n') return {
    src: '/images/projects/contentops-n8n/architecture.svg',
    alt: 'ContentOps: brief to validation, generation and quality policy; optional persisted human review; final authorization before ready. n8n calls a local Node.js/SQLite service; demo vendor responses are fixtures.',
    width: 1600,
    height: 1000,
    draft: false,
  }
  if (!ARCHITECTURE_DIAGRAMS_ENABLED) return undefined
  return diagrams[slug]
}
