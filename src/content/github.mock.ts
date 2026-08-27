import type { ActivityEvent, Repo, WorkItem } from '@/types/content'

/**
 * PLACEHOLDER MOCK DATA for the GitHub panel (a future REST swap). Consumed only
 * via the GitHubSource interface (src/lib/github) so swapping to the live API is a
 * one-file change. Currently DORMANT — not rendered anywhere. Repos/handle are real;
 * activity dates are illustrative placeholders.
 */
export const mockRepos: Repo[] = [
  {
    name: 'xeno-loop',
    description: 'Loop — AI marketing co-pilot: propose → approve → execute → attribute → learn.',
    language: 'TypeScript',
    stars: 0,
    forks: 0,
    url: 'https://github.com/HXRIkumar/xeno-loop',
    updatedAt: '2026-06-20',
    topics: ['agentic-ai', 'langgraph', 'llm', 'nextjs'],
  },
  {
    name: 'talentgraph-ai',
    description: 'Explainable talent intelligence — grounded skill extraction, multi-agent LangGraph.',
    language: 'Python',
    stars: 0,
    forks: 0,
    url: 'https://github.com/HXRIkumar/talentgraph-ai',
    updatedAt: '2026-05-12',
    topics: ['agentic-ai', 'langgraph', 'grounding', 'fastapi'],
  },
  {
    name: 'AURA',
    description: 'Privacy-first agentic data preprocessor — LLM reasons over metadata only.',
    language: 'Python',
    stars: 0,
    forks: 0,
    url: 'https://github.com/HXRIkumar/AURA-A-Privacy-Preserving-Agentic-Framework-for-LLM-Guided-Autonomous-Data-Preprocessing',
    updatedAt: '2026-04-28',
    topics: ['agentic-ai', 'langgraph', 'privacy', 'groq'],
  },
  {
    name: 'retail-rfm',
    description: 'Zero-dependency, type-safe npm library for RFM scoring & loyalty analytics.',
    language: 'TypeScript',
    stars: 0,
    forks: 0,
    url: 'https://github.com/HXRIkumar/retail-rfm',
    updatedAt: '2026-03-30',
    topics: ['npm', 'typescript', 'rfm', 'analytics'],
  },
]

export const mockActivity: ActivityEvent[] = [
  {
    type: 'push',
    repo: 'xeno-loop',
    message: 'Ground agent proposals on real per-channel numbers',
    date: '2026-06-20',
  },
  {
    type: 'push',
    repo: 'talentgraph-ai',
    message: 'Add content-sufficiency gate (refuse non-résumé input)',
    date: '2026-05-12',
  },
  {
    type: 'release',
    repo: 'retail-rfm',
    message: 'v1.0 — RFM scoring, segmentation, loyalty analytics',
    date: '2026-03-30',
  },
  {
    type: 'push',
    repo: 'AURA',
    message: 'Bound the agent to a 15-action step limit',
    date: '2026-04-28',
  },
]

export const mockCurrentWork: WorkItem[] = [
  {
    title: 'Agent delivery engine',
    repo: 'xeno-loop',
    status: 'in-progress',
    description: 'Idempotent receipts + dead-letter for out-of-order campaign events.',
  },
  {
    title: 'Grounded scoring',
    repo: 'talentgraph-ai',
    status: 'in-progress',
    description: 'Transparent score decomposition with provenance on every number.',
  },
  {
    title: 'Portfolio OS',
    repo: 'hari-portfolio',
    status: 'in-progress',
    description: 'The 3D MacBook cinematic and the workspace it boots into.',
  },
]
