import type { Project } from '@/types/content'

/**
 * Real projects — all agentic-AI: LLM reasoning + tool-calling, grounding/anti-
 * hallucination, human-in-the-loop, shipped to production. Cover/gallery imagery
 * is real, optimized product screenshots (public/images/projects/<slug>/); links
 * are live.
 */
export const projects: Project[] = [
  {
    slug: 'loop-ai-marketing-copilot',
    title: 'Loop — AI Marketing Co-Pilot',
    tagline:
      'An AI co-pilot that proposes, executes, attributes, and learns from campaigns — with a human approving every send.',
    year: '2026',
    role: 'Full-stack / Agentic AI Engineer',
    category: 'ai',
    featured: true,
    summary:
      'An AI co-pilot that proposes, executes, attributes, and learns from marketing campaigns — with a human approving every send.',
    description:
      'An AI-native mini-CRM built on one product bet — the agent is the hero, and a human is always in the loop. Loop reads the live database, proposes a complete campaign (audience + message + channel + expected impact) with its reasoning shown, waits for human approval, then executes, attributes the revenue, and learns from the result.',
    problem:
      'Marketers answer four questions daily — who to talk to, what to say, which channel, and did it drive revenue? Most tools answer one or two and leave the loop open: you blast a segment and never learn whether it worked, so the next campaign is just a guess.',
    solution:
      'Loop closes the loop with a provider-agnostic agent that reads live data and proposes a full campaign with its reasoning visible, but never sends anything itself — a human approves, then it executes through a real delivery pipeline, attributes revenue last-touch, and feeds outcomes back into a confidence-aware learning model that grounds the next proposal. Intelligence is woven into the product, not trapped in a chat box.',
    challenges: [
      {
        title: 'Grounding against hallucinated data',
        problem:
          "A smaller model was caught citing audience numbers that didn't match the tool's real output — hallucinating data in a hiring-critical context.",
        solution:
          'Forced sequential tool calls (parallel_tool_calls: false) so every decision grounds on the previous tool’s real result, and required proposals to cite the actual numbers pulled. The agent recommends "RCS converts best for dormant customers at X%" because the data says so — not because it guessed.',
      },
      {
        title: 'Async, unreliable delivery',
        problem:
          'Real delivery is async and unreliable — events arrive out of order, duplicated, or not at all.',
        solution:
          'Built a real queue + bounded-concurrency worker emitting out-of-order lifecycle events, with idempotent receipts reconciled by a pure state machine (max-rank over an immutable event log), retries with exponential backoff, and a dead-letter — so duplicates and out-of-order arrivals are correct by construction, and a retry heals a stuck send.',
      },
      {
        title: 'Safe by architecture',
        problem: 'Keep the agent safe even against adversarial data.',
        solution:
          'The agent never sends — it only persists a PROPOSED campaign a human approves, with a small Zod-validated read/propose toolset. The blast radius of any bad input is a proposal a human reviews.',
      },
    ],
    outcomes: [
      { label: 'Closed loop', value: 'Propose → approve → execute → attribute → learn' },
      { label: 'Delivery engine', value: 'Out-of-order events, idempotent receipts, retries + dead-letter' },
      { label: 'Grounding', value: 'Recommendations cite real per-channel numbers — none invented' },
      { label: 'Safe by architecture', value: 'The agent acts only after human approval' },
    ],
    stack: [
      'Next.js',
      'React',
      'TypeScript',
      'LangGraph-style agent loop',
      'OpenAI (gpt-4.1-mini)',
      'Prisma',
      'Supabase Postgres',
      'Express',
      'Zod',
      'Vercel',
      'Render',
    ],
    cover: {
      src: '/images/projects/loop-ai-marketing-copilot/cover.webp',
      alt: 'Loop dashboard — campaign KPIs, revenue distribution, and customer activity',
      width: 1600,
      height: 923,
    },
    gallery: [
      {
        src: '/images/projects/loop-ai-marketing-copilot/copilot.webp',
        alt: "Loop's AI co-pilot proposing a campaign with its reasoning and a human-approval prompt",
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/loop-ai-marketing-copilot/analytics.webp',
        alt: 'Loop analytics — channel performance and revenue-over-time attribution',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/loop-ai-marketing-copilot/admin-overview.webp',
        alt: 'Loop admin overview — company revenue, forecasts, and team performance',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/loop-ai-marketing-copilot/customers.webp',
        alt: 'Loop customer list with segments and lifetime value',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/loop-ai-marketing-copilot/content-studio.webp',
        alt: 'Loop AI Content Studio generating campaign copy and imagery',
        width: 1600,
        height: 923,
      },
    ],
    links: [
      { label: 'Live demo', href: 'https://xeno-loop-crm.vercel.app/login' },
      { label: 'GitHub', href: 'https://github.com/HXRIkumar/xeno-loop' },
    ],
  },
  {
    slug: 'talentgraph-ai',
    title: 'TalentGraph AI',
    tagline:
      'An explainable talent-intelligence platform that extracts grounded skill profiles and explains every score.',
    year: '2026',
    role: 'Agentic AI / Backend Engineer',
    category: 'ai',
    featured: true,
    summary:
      'An explainable talent-intelligence platform that extracts grounded skill profiles, maps career trajectories, and explains every score — built as a multi-agent LangGraph pipeline.',
    description:
      "TalentGraph AI reads a résumé, extracts a skill profile grounded in the résumé's own text, places skills in an embedding-based graph, surfaces adjacent skills, predicts career trajectories, and for every recommendation returns a transparent score decomposition plus a fairness check — orchestrated as a multi-agent graph (LangGraph).",
    problem:
      'An early version would happily return "8 skills present" with scores for a blank PDF, and read "Plan C" / "go to the store" in a recipe as the skills C and Go. That’s exactly the failure mode a hiring-AI product cannot ship.',
    solution:
      'I made the system honest by construction — a content-sufficiency gate short-circuits non-résumé input to a zero-skill, zero-score state with a plain-language reason; extraction is evidence-grounded so every skill is provably in the text; and every number is either a documented interpretable function or clearly labelled illustrative, with provenance travelling on every response. Five deterministic agents were refactored into LangGraph nodes.',
    challenges: [
      {
        title: 'Refusing junk input',
        problem: 'Stop the system from inventing skills/scores for junk input.',
        solution:
          'A content gate in the Resume Intelligence node returns insufficient_content for blank/unreadable/non-résumé files, and ambiguous single-token matches (C, R, Go) are dropped unless corroborated — verified by an adversarial harness (blank / not_a_resume / sparse / strong).',
      },
      {
        title: 'Trustworthy, explainable scores',
        problem: 'Make AI scores trustworthy in a domain where black-box scoring is unacceptable.',
        solution:
          'Scores are explicit weighted sums, so contributors are the literal decomposition; the LLM only phrases the rationale and is guarded against introducing new factors. Scoring depends only on skills/experience/role-history and emits bias warnings for any disallowed proxy.',
      },
    ],
    outcomes: [
      { label: 'Refuses to fabricate', value: 'Blank / non-résumé input returns an honest insufficient_content state' },
      { label: 'Evidence-grounded', value: 'Every skill provably in the résumé text — no C/Go/R false positives' },
      { label: 'Explainable scores', value: 'Contributors, method, rationale, confidence, and provenance on every score' },
      { label: 'Adversarially tested', value: 'A QA harness runs the real pipeline end-to-end' },
    ],
    stack: ['FastAPI', 'Python', 'LangGraph', 'sentence-transformers (MiniLM)', 'PostgreSQL', 'React', 'Docker'],
    cover: {
      src: '/images/projects/talentgraph-ai/cover.webp',
      alt: 'TalentGraph AI dashboard — résumé upload, score breakdown, and skills-gap analysis',
      width: 1600,
      height: 923,
    },
    gallery: [
      {
        src: '/images/projects/talentgraph-ai/skill-graph.webp',
        alt: 'TalentGraph AI skill graph with a per-skill explanation and evidence panel',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/talentgraph-ai/agent-pipeline.webp',
        alt: 'TalentGraph AI Lab showing the multi-agent analysis pipeline and decision breakdown',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/talentgraph-ai/career-trajectory.webp',
        alt: 'TalentGraph AI career-trajectory predictions from the current role',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/talentgraph-ai/workforce-intelligence.webp',
        alt: 'TalentGraph AI workforce-intelligence view of skills and gaps across a team',
        width: 1600,
        height: 923,
      },
    ],
    links: [{ label: 'GitHub', href: 'https://github.com/HXRIkumar/talentgraph-ai' }],
  },
  {
    slug: 'aura-agentic-preprocessor',
    title: 'AURA — Privacy-First Agentic Preprocessor',
    tagline:
      'An autonomous LangGraph agent that prepares datasets for ML — reasoning over metadata only, never raw rows.',
    year: '2026',
    role: 'Agentic AI Engineer',
    category: 'ai',
    featured: true,
    summary:
      'An autonomous LangGraph agent that prepares raw datasets for ML — reasoning over metadata only, so the LLM never sees a single raw data row.',
    description:
      'AURA is a privacy-preserving, LLM-powered preprocessing system that turns raw datasets into ML-ready formats without ever exposing raw data to the AI. An autonomous LangGraph controller reasons over dataset metadata only to dynamically select, sequence, and execute preprocessing steps — imputation, encoding, scaling, feature engineering.',
    problem:
      'Traditional preprocessing is either fully manual or, if you hand it to an LLM, leaks sensitive raw data into the model context. Neither is acceptable for privacy-sensitive ML.',
    solution:
      'AURA puts a privacy firewall between the data and the AI — a sanitizer strips raw rows and passes only statistical metadata (types, missing counts, distributions, PII flags) to the LLM. A LangGraph state machine then runs an observe → reason → act loop, choosing and sequencing atomic preprocessing tools, bounded by a step limit, until the dataset validates as ML-ready.',
    challenges: [
      {
        title: 'LLM-driven, zero data exposure',
        problem: 'Let an LLM intelligently drive preprocessing without ever seeing private data.',
        solution:
          'A zero-trust privacy firewall — the agent reasons only over sanitized metadata and PII-flagged column names; raw rows never enter the model context, enforced at the sanitizer boundary.',
      },
      {
        title: 'Bounded autonomy',
        problem: 'Keep an autonomous agent bounded and safe.',
        solution:
          'A LangGraph controller with a small Zod-style validated toolset (inspect / execute / validate) and a hard step-limit (max 15 actions), so the agent’s behaviour is auditable and can’t run away.',
      },
    ],
    outcomes: [
      { label: 'Zero-trust', value: 'The LLM sees only sanitized metadata — never raw rows' },
      { label: 'Autonomous', value: 'Observe → reason → act loop with tool-calling, no manual config' },
      { label: '88.3% mean accuracy', value: 'Across 7 benchmark datasets, zero manual configuration' },
      { label: 'Full-stack', value: 'FastAPI backend + React dashboard' },
    ],
    stack: ['Python', 'LangGraph', 'FastAPI', 'Groq', 'scikit-learn', 'Pandas', 'React', 'TypeScript'],
    cover: {
      src: '/images/projects/aura-agentic-preprocessor/cover.webp',
      alt: 'AURA pipeline complete — model performance metrics and the preprocessing steps applied',
      width: 1600,
      height: 859,
    },
    gallery: [
      {
        src: '/images/projects/aura-agentic-preprocessor/execution.webp',
        alt: 'AURA autonomously executing the preprocessing pipeline stage by stage',
        width: 1600,
        height: 867,
      },
      {
        src: '/images/projects/aura-agentic-preprocessor/configuration.webp',
        alt: 'AURA pipeline configuration in automatic mode, working from dataset statistics only',
        width: 1600,
        height: 869,
      },
      {
        src: '/images/projects/aura-agentic-preprocessor/missing-values.webp',
        alt: 'AURA choosing a per-column strategy for handling missing values',
        width: 1600,
        height: 857,
      },
      {
        src: '/images/projects/aura-agentic-preprocessor/encoding.webp',
        alt: 'AURA choosing a per-column encoding method for categorical features',
        width: 1600,
        height: 859,
      },
    ],
    links: [
      {
        label: 'GitHub',
        href: 'https://github.com/HXRIkumar/AURA-A-Privacy-Preserving-Agentic-Framework-for-LLM-Guided-Autonomous-Data-Preprocessing',
      },
    ],
  },
  {
    slug: 'retailiq',
    title: 'RetailIQ — Customer Intelligence Console',
    tagline:
      'Turns transactions into retention insights — RFM segmentation, grounded AI campaigns, and loyalty analytics.',
    year: '2026',
    role: 'Full-stack / AI Engineer',
    category: 'ai',
    featured: true,
    summary:
      'A customer-intelligence console that turns transactions into retention insights — RFM segmentation, AI-generated campaigns grounded in live segment data, and loyalty analytics.',
    description:
      "RetailIQ answers the questions before every retention decision: which customers are drifting, what they're worth, and what to send them. RFM quintile segmentation, campaign drafts generated against live segment statistics by Groq's llama-3.3-70b, and loyalty analytics — every computed figure carrying a provenance line stating source, basis, and time.",
    problem:
      'Retention teams drown in data but struggle to convert it into decisions — and general-purpose AI campaign tools happily hallucinate numbers or leak the API key through generation.',
    solution:
      'Each surface answers one standing question; campaigns are generated server-side against live RFM segment statistics with "what the model sees" shown for transparency, every figure carries provenance, and the whole generation path is hardened — rate limiting, strict Zod validation, prompt-injection mitigation, output screening, and a clean fallback to vetted templates so it never breaks or leaks.',
    challenges: [
      {
        title: 'No hallucinations, no leaks',
        problem: 'Generate AI campaigns without hallucinating numbers or leaking the API key.',
        solution:
          'Server-only generation grounded in real segment stats, user text delimited and sanitized, output screened for injection, the key never in model context — flagged drafts discarded for vetted templates.',
      },
      {
        title: 'Provenance on every figure',
        problem: 'Make AI output trustworthy to a finance/retention team.',
        solution:
          "Every computed figure carries a provenance line (source, basis, timestamp), and demo data is disclosed structurally in the pattern of Stripe's test mode.",
      },
    ],
    outcomes: [
      { label: 'Lighthouse 95–100', value: 'Across all four pages — Perf / A11y / Best-Practices / SEO' },
      { label: 'Grounded campaigns', value: 'Generated from live segment stats, provenance on every figure' },
      { label: 'Hardened', value: 'Rate limiting, Zod validation, prompt-injection mitigation, output screening' },
      { label: 'Graceful fallback', value: '25 vetted templates when the model is unavailable' },
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Groq (llama-3.3-70b)', 'Zod', 'Recharts', 'Vercel'],
    cover: {
      src: '/images/projects/retailiq/cover.webp',
      alt: 'RetailIQ overview — revenue, segment composition, and top customers',
      width: 1600,
      height: 923,
    },
    gallery: [
      {
        src: '/images/projects/retailiq/segments.webp',
        alt: 'RetailIQ RFM segmentation — Champions, Loyal, At-Risk and more',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/retailiq/campaigns.webp',
        alt: 'RetailIQ AI campaign generation grounded in live segment statistics',
        width: 1600,
        height: 923,
      },
      {
        src: '/images/projects/retailiq/loyalty.webp',
        alt: 'RetailIQ loyalty analytics — programme assessment and tier distribution',
        width: 1600,
        height: 923,
      },
    ],
    links: [
      { label: 'Live demo', href: 'https://retailiq-psi.vercel.app/dashboard' },
      { label: 'GitHub', href: 'https://github.com/HXRIkumar/retailiq' },
    ],
  },
]

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug)
}

export const projectSlugs = projects.map((p) => p.slug)
