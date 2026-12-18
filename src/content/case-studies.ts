/**
 * Home-page case studies: Problem -> What I built -> Result -> Stack.
 *
 * Every claim here is sourced from Hari's own handover docs, repos and test
 * reports (see PROGRESS.md -> "Content sources"). Rules kept deliberately:
 *  - no client/customer names, internal codes or confidential production counts;
 *  - NDA work is described at architecture level and never linked;
 *  - estimates and simulations are labelled as such, never as measured outcomes.
 */

export interface CaseStudyLink {
  label: string
  href: string
}

export interface CaseStudy {
  id: string
  org: string
  title: string
  /** Role · dates */
  meta: string
  /** Short plain-language state shown as a badge. */
  status: string
  /** One sentence a recruiter can read in three seconds. */
  summary: string
  /** The skimmable headline evidence (measured, or labelled otherwise). */
  highlight: string
  /** One line each for the 3D story card. `learned` is drawn from decisions in the repo/docs. */
  story: { problem: string; built: string; learned: string }
  problem: string
  built: string[]
  result: string[]
  stack: string[]
  links?: CaseStudyLink[]
  /** Honest boundary or confidentiality note, shown in small print. */
  note?: string
}

export const caseStudies: CaseStudy[] = [
  {
    id: 'xeno',
    org: 'Xeno',
    title: 'Forward Deployed Engineer Intern',
    meta: 'Customer Data Platform · internship, 2026',
    status: 'Production · customer-facing',
    highlight: 'Silent data-loss bug caught before merge',
    story: { problem: 'Live retail integrations had to change without losing a customer record.', built: 'A consent channel, POS migrations and DB changes, each shipped with a rollback.', learned: 'Write the rollback before the change.' },
    summary:
      'Integrations and customer data for enterprise retail accounts — changed live, with a rollback ready for every step.',
    problem:
      'Retail merchants run on POS, consent and customer-data integrations that have to keep working while they change. A wrong mapping or migration silently corrupts customer records, and customers notice before dashboards do.',
    built: [
      'Shipped a new consent channel end to end in a Java subsystem: entities, mappers and event sync, with zero-downtime schema migrations and a test matrix covering new and existing customer paths.',
      'Reproduced a production chunk-processing failure in a Node.js upload service locally against RabbitMQ, traced it through chunk state, schema and indexing, and specified the claim-guard fix.',
      'Audited production POS data in MySQL and Redshift before two merchant migrations; finding that tax exists only at bill level redefined the product-level mapping design.',
      'Every production database change ships with a backup table, a verification query and a ready-to-run rollback.',
    ],
    result: [
      'Caught a silent data-loss defect in review (an omitted key reset stored customer attributes) and sized its impact before it merged.',
      'Owned enterprise support tickets end to end and shipped POS integration migrations across several repositories.',
    ],
    stack: ['Java', 'Node.js', 'TypeScript', 'MySQL', 'Redshift', 'RabbitMQ', 'AWS'],
    note: 'Client names, account counts and internal details are confidential and deliberately left out.',
  },
  {
    id: 'talbotiq',
    org: 'TalbotIQ',
    title: 'Axiom — AI-assisted performance management',
    meta: 'Sole developer & PM · May – Sep 2026',
    status: 'Deployed on Cloud Run',
    highlight: '39/39 eval cases grounded · 1,804 tests',
    story: { problem: 'AI-written performance reviews are a liability unless a person stays in charge.', built: 'A multi-tenant HR platform where the AI proposes and a person approves.', learned: 'Put the approval gate in the data model, not the UI.' },
    summary:
      'A multi-tenant HR platform where the AI only proposes and a human approves every action — built, evaluated and deployed solo.',
    problem:
      'Performance reviews at small companies are skewed by recency bias and inconsistent managers. An AI that writes or changes reviews unsupervised is a liability: it has to be grounded, scoped to the caller and auditable.',
    built: [
      'A multi-tenant Django + React platform: goals and OKRs with scoring, reviews on a state machine, anonymised 360° feedback, check-ins, approval workflows.',
      '“The AI proposes, a human approves”: every AI output lands in pending review, is checked against 60 server-side RBAC capabilities and written to an insert-only audit log enforced in the database.',
      'An agent that plans, then asks for approval step by step: the LLM returns only action names, Python resolves parameters inside the caller’s tenant scope, and each step executes exactly once under a row lock.',
      'One LLM gateway for every model call (Vertex AI Gemini in production, OpenAI/Groq pluggable), plus OIDC/SAML SSO and TOTP MFA.',
    ],
    result: [
      '39/39 replay-eval cases stayed in scope and grounded; 18/18 pre-deployment checks passed, including a prompt-injection role override.',
      '1,804 backend and 538 AI unit tests passing; deployed on Cloud Run with Cloud SQL and Vertex AI. A full live-model eval run cost about $0.06.',
    ],
    stack: ['Python', 'Django', 'React', 'TypeScript', 'MySQL', 'Redis', 'Celery', 'Vertex AI', 'Cloud Run'],
    note: 'Built under NDA: architecture only, no code or screenshots. Happy to walk through it in an interview.',
  },
  {
    id: 'apollo-tyres',
    org: 'Apollo Tyres × SRM',
    title: 'ATTP — CAD tread-pattern tuning workbench',
    meta: 'Industry project, team of three · Jun – Oct 2026',
    status: 'Delivered for review',
    highlight: '2,360 tests · verified DXF round-trip',
    story: { problem: 'Engineers tuned tread geometry by hand, re-measuring after every edit.', built: 'A CAD workbench that edits DXF safely and re-measures every export.', learned: 'Never invent an engineering rule. Flag it and ask.' },
    summary:
      'A geometry tool that turns hours of manual CAD nudging into a guided, verified edit — and never invents an engineering rule.',
    problem:
      'After a tyre tread pattern is drawn, engineers adjust the geometry by hand to hit a target land-sea ratio, recalculating the land area after every edit. It is slow, repetitive and easy to get subtly wrong.',
    built: [
      'A local browser workbench over a Python polygon engine: reads DXF drawings, rebuilds closed polygons inside the pitch boundary and suggests land/groove/sipe labels for the designer to confirm.',
      'Moves selected walls or endpoints and rebuilds shared edges, with validity, contact and dimension checks; every change is previewed first and can be undone exactly.',
      'Exports DXF, BMP, Excel and a verification report — each exported DXF is reopened and re-measured before it counts.',
      'Unconfirmed tyre rules stay flagged placeholders; it runs fully offline with no API keys.',
    ],
    result: [
      '2,360 automated tests and 29 recorded browser workflows at the final freeze.',
      'Team estimate from the final review: roughly 11–15 hours of manual work per concept down to about 15 minutes (an estimate, not a controlled study).',
    ],
    stack: ['Python', 'ezdxf', 'Shapely', 'pytest', 'Docker'],
    note: 'Drawings and data belong to Apollo Tyres and are not shown.',
  },
  {
    id: 'loop',
    org: 'Loop',
    title: 'AI marketing co-pilot with a human in the loop',
    meta: 'Solo build · June 2026',
    status: 'Open source',
    highlight: '170 tests · grounded proposal in 4 tool calls',
    story: { problem: 'Marketers launch campaigns and never learn what actually worked.', built: 'An agent that proposes a campaign with its reasoning, then waits for approval.', learned: 'When a model invents numbers, fix the architecture, not the prompt.' },
    summary:
      'An agent that reads live CRM data, proposes a complete campaign with its reasoning, and never sends anything without approval.',
    problem:
      'Marketers have to decide who to talk to, what to say, which channel to use — and then never find out whether it worked, so the next campaign is a guess.',
    built: [
      'A mini-CRM where a provider-agnostic agent proposes audience, message, channel and expected impact, shows its reasoning, and waits for a human to approve.',
      'Grounding fix: a trace showed a model citing audience numbers that didn’t match its tool output, so tool calls run sequentially and every proposal cites the real figures it pulled.',
      'Safe by architecture: the agent can only persist a proposed campaign through a small Zod-validated toolset.',
      'A delivery service with a queue, bounded concurrency, out-of-order lifecycle events, idempotent receipts, retries with backoff and a dead-letter queue; revenue is attributed back to the campaign.',
    ],
    result: [
      '158 CRM tests and 12 delivery-service tests passing with a production build.',
      'A live agent run grounds a full campaign proposal in 4 tool calls, about 9 seconds.',
    ],
    stack: ['Next.js', 'TypeScript', 'OpenAI', 'Prisma', 'Postgres', 'Express', 'Zod'],
    links: [
      { label: 'Source on GitHub', href: 'https://github.com/HXRIkumar/xeno-loop' },
      { label: 'Full case study', href: '/work/loop-ai-marketing-copilot' },
    ],
  },
  {
    id: 'checkmate',
    org: 'CHECKMATE',
    title: 'Catching wrong-bag packing with one camera',
    meta: 'Computer-vision R&D · Dec 2026',
    status: 'R&D · simulated results only',
    highlight: 'Simulated: 2 of 2 swaps flagged where scans saw none',
    story: { problem: 'Lookalike items land in the wrong bag while every scan still matches.', built: 'A one-camera tracker that flags the swap before the bag is sealed.', learned: 'Measure the model first: barcodes beat a 40%-accurate vision guess.' },
    summary:
      'Every barcode scanned, both bag counts matched — and both customers still got the wrong order. This prototype catches that.',
    problem:
      'When one packer fills two orders at once, lookalike items end up in the wrong bags. Scans and item counts still match, so existing checks never fire.',
    built: [
      'An offline Python pipeline: a scan ledger with idempotent unit IDs plus a fixed-camera tracker that combines appearance and motion.',
      'An item only counts as packed after a visible path into a bag and 400 ms of stability; a wrong-bag warning clears only after a verified correction.',
      'It abstains and asks for a check on occlusion, unscanned items or camera movement, and every run writes an auditable record with source and code hashes.',
      'Tested DINOv2 for product recognition, measured it (39.9% on forced choices) and kept barcode scans as the source of truth.',
    ],
    result: [
      'On a simulated replay, scan-only checks raised 0 alerts; the ledger flagged both swaps 400 ms after release.',
      '9/9 generated scenarios behaved as expected with appearance + motion, versus 5/9 with position alone.',
    ],
    stack: ['Python', 'OpenCV', 'NumPy', 'DINOv2'],
    note: 'No real packing sessions have been evaluated yet; all numbers come from simulated or generated data.',
  },
]
