import type { Project } from '@/types/content'

export const leadScoutProject: Project = {
  slug: 'leadscout',
  accent: '#f59e0b',
  title: 'LeadScout — evidence-first research CLI',
  tagline:
    'Turns public company pages into an inspectable opportunity brief and drops claims it cannot quote from the source.',
  year: '2026',
  role: 'Python / Applied AI Engineer',
  category: 'tooling',
  featured: false,
  status: 'Open source',
  primaryAction: {
    label: 'View source',
    href: 'https://github.com/HXRIkumar/Leadscout',
  },
  summary:
    'A local, single-operator research tool that crawls public pages, verifies quotes, produces self-contained briefs and can scaffold a small retrieval demo. It does not send email automatically.',
  description:
    'LeadScout is intentionally a CLI rather than a hosted SaaS. It stores pipeline state locally, can run without model keys, and writes standalone HTML or Markdown reports where each displayed claim carries a source quote and URL.',
  problem:
    'Prospecting research is easy to automate badly: stale pages, invented claims and opaque scores can turn a helpful brief into a credibility risk.',
  solution:
    'The pipeline crawls a bounded set of public pages, extracts candidate signals, rejects a claim when its quote cannot be recovered from fetched text, labels cost figures as estimates and preserves source dates in the output.',
  challenges: [
    {
      title: 'Fail closed on evidence',
      problem: 'An attractive diagnosis is harmful if its supporting quote was paraphrased or invented.',
      solution:
        'The verifier normalizes limited formatting damage, then recovers the exact source substring. Unmatched claims are dropped and logged instead of appearing in the report.',
    },
    {
      title: 'Useful without a paid model',
      problem: 'A local proof should not become unusable when an API key is absent.',
      solution:
        'Research, scoring, report generation and BM25 demo scaffolding have deterministic paths, while provider calls sit behind budget-aware adapters.',
    },
  ],
  outcomes: [
    { label: 'Precision', value: '92.3% (12 of 13), up from 10.5%' },
    { label: 'Recall', value: '60.0% (12 of 20), F1 72.7%' },
    { label: 'Verifier false drops', value: '37.6% → 0.0%' },
    { label: 'Output', value: 'Self-contained HTML + Markdown briefs' },
    { label: 'Evidence rule', value: 'Unverifiable claims are dropped' },
    { label: 'Operation', value: 'Local SQLite, no automatic sending' },
    { label: 'Demo mode', value: 'Offline when cached pages exist' },
  ],
  proof: [
    'eval/RESULTS.md: 26 hand-labelled pages, 20 expected signals and 11 pages labelled empty to measure precision.',
    '255 tests run with no network and no keys.',
  ],
  limitations: [
    'Cached third-party pages are gitignored, so a fresh clone cannot reproduce the offline company demo without fixtures.',
    'The labelled set is small and was also used to tune the rules, so these numbers are optimistic.',
    'This is a local operator tool, not a hosted multi-user product.',
  ],
  stack: ['Python', 'SQLite', 'BM25', 'HTML reports', 'Provider adapters', 'pytest'],
  cover: {
    src: '/images/projects/leadscout/showcase.webp',
    alt: 'LeadScout commands from its README, with the measured extraction precision: 92.3%, up from 10.5%',
    width: 1600,
    height: 1000,
  },
  gallery: [],
  links: [{ label: 'View source', href: 'https://github.com/HXRIkumar/Leadscout' }],
}
