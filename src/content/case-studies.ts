/**
 * Home-page case studies: Problem -> What I built -> Result -> What I learned -> Stack.
 *
 * Sources: Hari's career context (Dec 2026), his repos' handover docs and test
 * reports, and the eval reports of his own builds. Rules kept deliberately:
 *  - no client/customer names or internal identifiers;
 *  - estimates and simulations are labelled as such, never as measured outcomes;
 *  - a technology appears in a stack only where it was actually used.
 */

export interface CaseStudyLink {
  label: string
  href: string
}

export interface CaseStudyMetric {
  value: string
  label: string
}

export interface CaseStudy {
  id: string
  org: string
  /** Two or three words for the 3D story's list. */
  short: string
  /** Shown on the home page (five fit the card stack); the rest are reached from other sections. */
  featured?: false
  /** Square logo tile; projects without an employer get a monogram. */
  logo?: string
  title: string
  /** Role · dates */
  meta: string
  /** Short plain-language state shown as a badge. */
  status: string
  /** One sentence a recruiter can read in three seconds. */
  summary: string
  /** The skimmable headline evidence (measured, or labelled otherwise). */
  highlight: string
  /** Two or three numbers for the home card; estimates and simulations say so in the label. */
  metrics: CaseStudyMetric[]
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
  // README and data/evals/results of HXRIkumar/switchboard, measured 2026-12-19.
  {
    id: 'switchboard',
    org: 'Switchboard',
    short: 'Support agent',
    title: 'A support agent that can change real orders',
    meta: 'Own project · December 2026',
    status: 'Open source',
    highlight: '91% task success on 170 graded conversations, against 80% for a single agent',
    metrics: [
      { value: '91%', label: 'task success on 170 graded conversations, against 80% for a single agent with the same tools' },
      { value: '90%', label: 'of handovers to a person were needed, against 55% for the single agent' },
      { value: '$0.001', label: 'model cost per conversation, under a hard spending cap' },
    ],
    story: {
      problem: 'Support agents break on vague messages, timeouts and customers who lie.',
      built: 'A LangGraph agent whose limits live in code and signed tokens, not in the prompt.',
      learned: 'The prompt is not a security boundary. Give the model nothing worth forging.',
    },
    summary:
      'It looks up and changes real orders in a demo store, checks its reply against the evidence, and hands over to a person when it should.',
    problem:
      'Demos of support agents assume clear messages and systems that answer. Real support has vague requests, services that time out, processes that die halfway and customers who lie, and a wrong refund costs money.',
    built: [
      'A fixed path for every message: work out the request, search policies and orders, decide in code whether a person must take it, draft a reply, check it against the evidence.',
      'Order and helpdesk tools behind MCP servers. Whose order a tool returns comes from a signed token, so a hijacked model has no email address or role to forge.',
      'Checkpointed steps and idempotency keys: a run killed right after a write resumes without a second refund.',
      'Replies have to be provable: policy facts need a quote found in the source, and every amount and date must appear in the evidence.',
      'Refunds always need a person’s approval, and every model call is priced against a hard cap.',
    ],
    result: [
      '91% task success on 170 conversations with three attempts each (95% interval 87% to 95%); 87% on the 44 conversations held out from tuning. A single agent with the same tools scored 80%.',
      '90% handover precision against 55%, with every conversation that needed a person handed over.',
      'The trade-off: a median reply takes 5.6 seconds, against 2.9 for the single agent. 15% of conversations still contained at least one unsupported claim.',
    ],
    stack: ['Python', 'LangGraph', 'FastAPI', 'MCP', 'Hybrid retrieval', 'Next.js', 'OpenAI', 'pytest', 'GitHub Actions'],
    links: [{ label: 'Source on GitHub', href: 'https://github.com/HXRIkumar/switchboard' }],
    note: 'The store, its policies and its customers are made up; the systems behind it are working code. Graded by a second model.',
  },
  {
    id: 'loop',
    org: 'Loop',
    short: 'Campaign agent',
    title: 'A marketing agent that waits for a yes',
    meta: 'Own project · 2026',
    status: 'Live demo · open source',
    highlight: '126/126 live eval runs · 0 ungrounded numbers · ~$0.002/request',
    metrics: [
      { value: '126/126', label: 'live eval runs passed (42 cases × 3); 0 of 953 numbers ungrounded' },
      { value: '87.5% → 100%', label: 'pass rate from prompt v1 to v5, as the evals found failures' },
      { value: '~$0.002', label: 'per request, with p95 latency of 10.5 s' },
    ],
    story: {
      problem: 'Marketers launch campaigns and never learn what actually worked.',
      built: 'A CRM agent that proposes campaigns with evidence, then waits for approval.',
      learned: 'When a model invents numbers, fix the architecture, not the prompt.',
    },
    summary:
      'An AI CRM agent that reads live data, proposes a complete campaign with its reasoning, and never sends anything without approval.',
    problem:
      'Marketers have to decide who to talk to, what to say and which channel to use, and then never find out whether it worked, so the next campaign is a guess.',
    built: [
      'A tool-calling agent that proposes audience, message, channel and expected impact, shows its evidence, and waits for a human to approve.',
      'Evals in CI on every PR: a 42-case golden set with deterministic graders on Promptfoo, record/replay, and a 90% gate. Prompt versions v1–v5 each fixed failures the evals found.',
      'Tracing with OpenTelemetry (GenAI conventions) into Langfuse: latency, tokens and cost per run.',
      'An MCP server (stdio and Streamable HTTP) exposing the tools, scoped to the caller’s customers.',
      'A delivery service with a queue, idempotent receipts, retries and a dead-letter queue; revenue is attributed back to the campaign.',
    ],
    result: [
      '3 live runs of the 42-case golden set: 126/126 passed, 0 of 953 numbers ungrounded (v1 scored 87.5%, with 6 invented numbers).',
      'p95 latency 10.5 s at about $0.002 per request.',
    ],
    stack: ['TypeScript', 'Next.js', 'React', 'Node.js', 'Express', 'Prisma', 'PostgreSQL', 'Zod', 'OpenAI',
      'Promptfoo', 'OpenTelemetry', 'Langfuse', 'MCP', 'Docker', 'GitHub Actions'],
    links: [
      { label: 'Source on GitHub', href: 'https://github.com/HXRIkumar/loopwise' },
      { label: 'Eval history', href: 'https://github.com/HXRIkumar/loopwise/tree/main/apps/crm/evals/history' },
      { label: 'Full case study', href: '/work/loop-ai-marketing-copilot' },
    ],
  },
  {
    id: 'talbotiq',
    logo: '/images/logos/talbotiq.webp',
    org: 'TalbotIQ',
    short: 'AI-assisted reviews',
    title: 'Performance reviews that AI drafts and people decide',
    meta: 'Software Engineering Intern, AI and full-stack · Malaysia · May – Nov 2026',
    status: 'Deployed on GCP',
    highlight: '39/39 eval cases grounded · 1,804 tests',
    metrics: [
      { value: '39/39', label: 'replay-eval cases stayed in scope and grounded' },
      { value: '1,804', label: 'backend tests passing, plus 538 AI unit tests' },
      { value: '~$0.06', label: 'for a full live-model eval run' },
    ],
    story: {
      problem: 'AI-written performance reviews are a liability unless a person stays in charge.',
      built: 'A multi-tenant HR platform where the AI proposes and a person approves.',
      learned: 'Put the approval gate in the data model, not the UI.',
    },
    summary:
      'A performance-management system I owned end to end. Every AI draft waits for a person to approve it, inside their own permissions.',
    problem:
      'Performance reviews at small companies are skewed by recency bias and inconsistent managers. An AI that writes or changes reviews unsupervised is a liability: it has to be grounded, scoped to the caller and auditable.',
    built: [
      'Role-based workflows for employees, managers, HR and admins: KPIs, goals and OKRs, reviews on a state machine, 360° feedback and analytics.',
      'Backend on Django REST Framework with Celery background jobs and Redis; React/Vite frontend; containerised with Docker Compose on GCP.',
      '“The AI proposes, a person approves”: every AI output lands in pending review, is checked against server-side RBAC and written to an insert-only audit log.',
      'One LLM gateway for every model call (Vertex AI Gemini in production, OpenAI/Groq pluggable), plus OIDC/SAML SSO and TOTP MFA.',
      'Contributed to the company website revamp, focused on AI product storytelling.',
    ],
    result: [
      '39/39 replay-eval cases stayed in scope and grounded; 18/18 pre-deployment checks passed, including a prompt-injection role override.',
      '1,804 backend and 538 AI unit tests passing. A full live-model eval run cost about $0.06.',
    ],
    stack: ['Python', 'Django', 'DRF', 'Celery', 'Redis', 'MySQL', 'React', 'Vite', 'TypeScript', 'Docker',
      'GCP (Cloud Run, Cloud SQL)', 'Vertex AI (Gemini)', 'pytest', 'GitHub Actions'],
    note: 'No code or screenshots from the product are shown. Happy to walk through the architecture.',
  },
  {
    id: 'xeno',
    logo: '/images/logos/xeno.webp',
    org: 'Xeno',
    short: 'Customer data platform',
    title: 'Integrations and data fixes for national retail brands',
    meta: 'Forward Deployed Engineer Intern · Jul – Dec 2026',
    status: 'Production · customer-facing',
    highlight: '~177 PRs across 12 repos · race condition fixed under 100 concurrent ops',
    metrics: [
      { value: '~177', label: 'production PRs across 12 repositories in six months' },
      { value: '100', label: 'concurrent operations: the duplicate-hierarchy race, fixed with Redis locks' },
    ],
    story: {
      problem: 'National retail brands needed integrations, consent and loyalty sites changed live, without losing data.',
      built: 'Loyalty microsites, POS/SFTP/webhook pipelines, consent tooling and Claude Code agents.',
      learned: 'Write the rollback before the change.',
    },
    summary:
      'Shipped loyalty microsites, customer-data integrations and privacy tooling to production for national retail and restaurant brands.',
    problem:
      'Retail and restaurant brands run loyalty programmes on top of POS systems, file drops and webhooks that keep changing. Every new merchant, migration or consent rule has to go live without dropping a customer record, and customers notice problems before dashboards do.',
    built: [
      'Customer-facing loyalty microsites, shipped end to end: config → dev → staging → prod.',
      'Data integrations into the customer data platform: POS migrations, SFTP file ingestion, webhook and upload pipelines.',
      'Consent and privacy tooling: a call-consent channel, an unsubscribe flow, and an admin PII-decryption utility (bulk CSV upload + API).',
      'Fixed a production race condition that created duplicate product hierarchies, using Redis distributed locks, tested under 100 concurrent operations.',
      'Production RCAs with SQL across MySQL, StarRocks and Redshift, as part of the Data Health on-call rotation.',
      'AI: Claude Code agents and skills for read-only data investigations and for automating merchant microsite configuration.',
    ],
    result: [
      '~177 PRs across 12 repositories in six months; every production change shipped with backup and rollback scripts.',
      'Caught a silent data-loss defect in review (an omitted key reset stored customer attributes) and sized its impact before it merged.',
    ],
    stack: ['Java', 'Spring Boot', 'TypeScript', 'Node.js', 'Next.js', 'MySQL', 'StarRocks', 'Redshift', 'MongoDB', 'Redis',
      'RabbitMQ', 'AWS (EKS, S3, CloudFront)', 'Kubernetes', 'Jenkins', 'Terraform', 'Claude Code', 'MCP'],
    note: 'Client names and internal details are confidential and deliberately left out.',
  },
  {
    id: 'apollo-tyres',
    logo: '/images/logos/apollo-tyres.webp',
    org: 'Apollo Tyres',
    short: 'CAD tuning workbench',
    title: 'Tyre tread patterns tuned in minutes, not a working day',
    meta: 'R&D industry project (software) · Apr – Oct 2026',
    status: 'Delivered to R&D',
    highlight: '11–15 h → ~15 min per concept (estimated) · 2,360 tests',
    metrics: [
      { value: '~15 min', label: 'per tread concept, from 11–15 hours by hand (team estimate)' },
      { value: '2,360', label: 'automated tests at the final freeze' },
    ],
    story: {
      problem: 'Engineers tuned tread geometry by hand, re-measuring after every edit.',
      built: 'A CAD workbench that automates land-sea tuning and re-measures every export.',
      learned: 'Never invent an engineering rule. Flag it and ask.',
    },
    summary:
      'A CAD automation workbench that turns hours of manual tread-pattern tuning into a guided, verified edit.',
    problem:
      'After a tyre tread pattern is drawn, engineers adjust the geometry by hand to hit a target land-sea ratio, recalculating the land area after every edit. It is slow, repetitive and easy to get subtly wrong.',
    built: [
      'A browser workbench with a FastAPI backend over a Python polygon engine (ezdxf, Shapely): reads DXF drawings and rebuilds closed polygons inside the pitch boundary.',
      'Automated land-sea ratio tuning, polygon editing and multi-pitch generation, with validity, contact and dimension checks; every change is previewed first and can be undone exactly.',
      'DXF, Excel and JSON outputs; each exported DXF is reopened and re-measured before it counts.',
      'Unconfirmed tyre rules stay flagged placeholders instead of being guessed.',
    ],
    result: [
      'Tread-pattern tuning cut from 11–15 hours to about 15 minutes per concept (team estimate, not a controlled study).',
      '2,360 automated tests at the final freeze.',
    ],
    stack: ['Python', 'FastAPI', 'ezdxf', 'Shapely', 'JavaScript', 'pytest', 'Docker'],
    note: 'Drawings and data belong to Apollo Tyres and are not shown.',
  },
  {
    id: 'checkmate',
    featured: false,
    org: 'CHECKMATE',
    short: 'Packing check',
    title: 'Catching wrong-bag packing with one camera',
    meta: 'Computer-vision R&D · 2026',
    status: 'R&D · simulated results only',
    highlight: 'Simulated: 2 of 2 swaps flagged where scans saw none',
    metrics: [
      { value: '2 of 2', label: 'packing swaps flagged where scans saw none (simulated)' },
      { value: '9/9', label: 'generated scenarios correct, vs 5/9 with position alone' },
    ],
    story: {
      problem: 'Lookalike items land in the wrong bag while every scan still matches.',
      built: 'A one-camera video pipeline that flags the swap before the bag is sealed.',
      learned: 'Measure the model first: barcodes beat a 40%-accurate vision guess.',
    },
    summary:
      'Every barcode scanned, both bag counts matched, and both customers still got the wrong order. This computer-vision prototype catches that.',
    problem:
      'When one packer fills two orders at once, lookalike items end up in the wrong bags. Scans and item counts still match, so existing checks never fire.',
    built: [
      'A video pipeline: a scan ledger with idempotent unit IDs plus a fixed-camera tracker that combines appearance and motion.',
      'An item only counts as packed after a visible path into a bag and 400 ms of stability; a wrong-bag warning clears only after a verified correction.',
      'An evaluation harness with auditable run records (source and code hashes) and a separate scorer.',
      'Tested DINOv2 for product recognition, measured it (39.9% on forced choices) and kept barcode scans as the source of truth.',
    ],
    result: [
      'On a simulated replay, scan-only checks raised 0 alerts; the ledger flagged both swaps 400 ms after release.',
      '9/9 generated scenarios behaved as expected with appearance + motion, versus 5/9 with position alone.',
    ],
    stack: ['Python', 'OpenCV', 'PyTorch', 'DINOv2 (Hugging Face)', 'NumPy', 'PyAV'],
    note: 'No real packing sessions have been evaluated yet; all numbers come from simulated or generated data.',
  },
]

/** The five in the home page's card stack. */
export const featuredStudies = caseStudies.filter((study) => study.featured !== false)
