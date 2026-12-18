import type { Project } from '@/types/content'

// Facts from the AgentProof README and reports/ANSWER_FINDINGS.md (64-case suite,
// independent offline auditor). The walkthrough tickets show behaviour, not accuracy.
export const agentProofProject: Project = {
  slug: 'agentproof',
  accent: '#fb7185',
  title: 'AgentProof — cited support drafts with a measured LLM runtime',
  tagline:
    'Turns product docs and support tickets into cited drafts that a person reviews and exports, with a 64-case eval behind the answer engine.',
  year: '2026',
  role: 'Python / Applied AI Engineer',
  category: 'ai',
  featured: false,
  status: 'Open source',
  primaryAction: {
    label: 'Open the recorded demo',
    href: 'https://hxrikumar.github.io/AgentProof/',
  },
  summary:
    'A local support desk: versioned knowledge, a durable ticket queue, drafts that must quote their source, a critic with a retry budget, and explicit human review before anything is exported.',
  description:
    'AgentProof connects versioned knowledge, durable ticket processing, structured and cited drafts, explicit review and a portable handoff. Its answer engine retrieves evidence, validates output, gives targeted correction feedback and records the cost of every attempt. A Python SDK and a React UI share the same FastAPI service.',
  problem:
    'Support teams answer the same invitation, integration and billing questions every week. The answer is usually in the docs, but someone still has to find the right policy version, write the reply and decide when to hand off. A plausible LLM answer is not enough for that workflow.',
  solution:
    'Hybrid retrieval (MiniLM embeddings plus BM25) over versioned documents feeds a typed LLM draft. Schema and exact-quotation checks gate it, a critic sends targeted feedback within a bounded retry budget, and a reviewer edits, approves or escalates before a version-checked JSON export.',
  challenges: [
    {
      title: 'Quote it, or escalate it',
      problem: 'A reply that sounds right but cites nothing is a liability in front of a customer.',
      solution:
        'Every draft must carry an exact quotation from a specific document version. In the recorded run a webhook question failed the quotation check on all three attempts, so the draft was kept and escalated rather than sent.',
    },
    {
      title: 'Measure the runtime, not the demo',
      problem: 'Four walkthrough tickets show how the product behaves; they say nothing about accuracy.',
      solution:
        'A frozen 64-case suite (24 answerable, 24 unanswerable, 16 extraction) is scored by an independent offline auditor, with paired confidence intervals and the cost and latency of each policy.',
    },
    {
      title: 'Money needs a person',
      problem: 'A model should never be the one to approve a refund.',
      solution: 'Financial requests are routed to escalation and approval is blocked; the export keeps the handoff reason.',
    },
  ],
  outcomes: [
    { label: 'Correct answers', value: '38/64 → 50/64 with validation and correction' },
    { label: 'Improvement', value: '+18.8 points, 95% CI +9.4 to +29.7' },
    { label: 'Retries', value: '0.453 per query on average' },
    { label: 'Local model', value: 'Qwen3.5-4B (4-bit, MLX); no hosted key needed' },
  ],
  proof: [
    'reports/ANSWER_FINDINGS.md: the frozen suite, paired intervals, and cost and latency per policy.',
    'A public recorded demo with the model’s actual outputs, including a failed citation and two escalations.',
    'Python SDK and integration guide; CI on GitHub Actions.',
  ],
  limitations: [
    'The walkthrough tickets demonstrate behaviour, not support accuracy or productivity gains.',
    'Close comparisons are within noise: a repeat run reversed a one-case difference between two policies.',
    'A single-user local workspace; no Zendesk, Gmail or CRM connector is claimed.',
  ],
  stack: ['Python', 'FastAPI', 'Pydantic', 'SQLite', 'sentence-transformers', 'BM25', 'MLX', 'React', 'TypeScript'],
  cover: {
    src: '/images/projects/agentproof/showcase.webp',
    alt: 'AgentProof work queue: an approved, cited reply to an expired-invitation ticket, with escalated tickets beside it',
    width: 1600,
    height: 1000,
  },
  gallery: [
    {
      src: '/images/projects/agentproof/support-citation-failure.webp',
      alt: 'A webhook ticket whose draft failed the runtime quotation check, shown with its cited evidence and escalated',
      width: 1440,
      height: 1100,
    },
    {
      src: '/images/projects/agentproof/support-evidence-desktop.webp',
      alt: 'The evidence tab: the cited passage, its document version and the source text',
      width: 1440,
      height: 1100,
    },
  ],
  links: [
    { label: 'View source', href: 'https://github.com/HXRIkumar/AgentProof' },
    { label: 'Measured results', href: 'https://github.com/HXRIkumar/AgentProof/blob/main/reports/ANSWER_FINDINGS.md' },
    { label: 'Recorded demo', href: 'https://hxrikumar.github.io/AgentProof/' },
  ],
}
