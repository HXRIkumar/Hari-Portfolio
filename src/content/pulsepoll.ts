import type { Project } from '@/types/content'

export const pulsePollProject: Project = {
  slug: 'pulsepoll',
  accent: '#7c5cff',
  title: 'PulsePoll — live polling that recovers',
  tagline:
    'Create a poll, share one link and watch the room answer live — without making Redis the source of truth.',
  year: '2026',
  role: 'Full-stack / Realtime Systems Engineer',
  category: 'product',
  featured: true,
  status: 'Live',
  primaryAction: {
    label: 'Try the live product',
    href: 'https://pulsepoll-live.onrender.com/',
  },
  summary:
    'A live polling product with guest voting, versioned updates and durable vote acceptance. The public demo is suitable for evaluation, not an SLA-backed service.',
  description:
    'PulsePoll lets a host create a question, share a URL or QR code and watch answers move across connected screens. Source inspection confirmed a React client, Go/Gin API, MongoDB durable state, a transactional outbox, Redis snapshots and Pub/Sub fan-out, plus reconnect reconciliation from a versioned snapshot.',
  problem:
    'A live poll has two jobs that can conflict: feel immediate to the room and keep every accepted vote correct when a connection, process or cache fails.',
  solution:
    'The synchronous vote path commits the ballot, new totals/version and an outbox event in MongoDB before returning accepted. A relay applies the complete versioned snapshot to Redis once and publishes it to WebSocket viewers. Reconnecting clients replace local state from a durable snapshot instead of guessing what they missed.',
  challenges: [
    {
      title: 'Durability before fan-out',
      problem: 'Publishing first can show a vote that was never durably stored; writing then publishing can lose the live update after a crash.',
      solution:
        'A MongoDB transaction stores the ballot, count/version update and outbox event together. Redis remains the fast fan-out layer, not the acceptance boundary.',
    },
    {
      title: 'Duplicate and reconnect behavior',
      problem: 'Retries can count twice, while Pub/Sub can drop events for disconnected clients.',
      solution:
        'A unique vote-claim index protects one vote per browser identity, versioned events make gaps visible, and REST snapshot reconciliation repairs the view after reconnect.',
    },
    {
      title: 'Honest anonymous voting',
      problem: 'A browser cookie cannot prove one human across devices or cleared storage.',
      solution:
        'The product describes this as abuse friction, not identity verification. Stronger guarantees would require accounts or another identity contract.',
    },
  ],
  outcomes: [
    { label: 'Acceptance boundary', value: 'MongoDB transaction' },
    { label: 'Live delivery', value: 'Redis + WebSocket fan-out' },
    { label: 'Recovery', value: 'Versioned snapshot reconciliation' },
    { label: 'Guest path', value: 'No voter account required' },
  ],
  proof: [
    'Live homepage and login verified on 20 September 2026.',
    'Authoritative source checkout inspected locally, including vote transaction, outbox relay, WebSocket stream and duplicate-claim index.',
    'CI runs an integration test that launches 100 concurrent voters and requires exactly 100 durable votes.',
    'A local k6 run accepted 401 of 401 votes with a p95 vote latency of 10.09 ms, and MongoDB and Redis counts matched.',
  ],
  limitations: [
    'The Render free service can cold-start and does not provide an SLA.',
    'One vote per browser is not the same as one vote per person.',
    'The load test ran on a local machine: no public load-capacity or security-audit claim is made here.',
  ],
  stack: ['Go', 'Gin', 'React', 'TypeScript', 'MongoDB', 'Redis', 'WebSockets', 'Docker', 'Render'],
  cover: {
    src: '/images/projects/pulsepoll/showcase.webp',
    alt: 'PulsePoll landing page: a live poll card with results moving as votes arrive',
    width: 1600,
    height: 1000,
  },
  gallery: [
    {
      src: '/images/projects/pulsepoll/live-poll.png',
      alt: 'PulsePoll live poll showing answer choices and synchronized results',
      width: 1280,
      height: 1024,
    },
    {
      src: '/images/projects/pulsepoll/owner-dashboard.png',
      alt: 'PulsePoll owner dashboard for creating and managing polls',
      width: 1440,
      height: 1000,
    },
    {
      src: '/images/projects/pulsepoll/landing.png',
      alt: 'PulsePoll public landing page explaining the guest voting flow',
      width: 1440,
      height: 2010,
    },
  ],
  links: [
    { label: 'Try the live product', href: 'https://pulsepoll-live.onrender.com/' },
    { label: 'View source', href: 'https://github.com/HXRIkumar/pulsepoll' },
  ],
}
