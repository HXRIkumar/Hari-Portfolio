import type { Project } from '@/types/content'

export const contentopsProject: Project = {
  slug: 'contentops-n8n',
  accent: '#38bdf8',
  title: 'ContentOps — n8n Approval Pipeline',
  tagline: 'From content brief to reviewed copy: a working n8n demonstration with human approval and tested failure paths.',
  year: '2026',
  role: 'AI & Automation Engineer',
  category: 'tooling',
  featured: true,
  status: 'Interactive demo',
  primaryAction: { label: 'Try the walkthrough', href: '/demo/contentops' },
  summary: 'A content-operations demonstration that pauses for a human decision, preserves edits, suppresses duplicate submissions and records failed runs.',
  description: 'Built with AI-assisted development and verified against a local n8n instance. The main workflow contains 31 operational nodes, backed by a Node.js/SQLite integration service. Demo mode uses deterministic AI, Notion and Telegram fixtures; it does not claim live vendor validation or paid-client results. The public walkthrough is an interactive illustration, not a remote n8n connection.',
  problem: 'Generating a draft is only one step. A useful workflow must also decide what needs review, preserve the approved version, handle duplicate requests and make a failed delivery visible.',
  solution: 'n8n owns validation, branching, bounded retries, a persistent Wait node and error routing. A small integration service owns atomic request claims, expiring review links, recorded human decisions and provider adapters. A final check blocks rejected, expired or unapproved content before it can be marked ready.',
  challenges: [
    { title: 'A human decision that survives the pause', problem: 'A webhook payload must not be mistaken for permission to deliver.', solution: 'A single-use decision is persisted before resuming the authenticated n8n Wait. The next node reads the stored decision; opening a review link alone never approves a draft.' },
    { title: 'Duplicates and uncertain provider responses', problem: 'Resubmission and retries can create duplicate cards or messages.', solution: 'Atomic request claims reject conflicting IDs. Known-success receipts suppress repeated effects; the Notion adapter reconciles by Request ID. Ambiguous Telegram failures remain a documented limitation, not an exactly-once promise.' },
    { title: 'Proof beyond the happy path', problem: 'A successful demo cannot establish how the system behaves when something goes wrong.', solution: '12 integration checks execute real n8n paths, including approval with edits, rejection, retry recovery, malformed output and the published error workflow. 18 unit and adapter checks cover policy and persistence. Vendor calls in these tests are simulated.' },
  ],
  outcomes: [
    { label: 'Main workflow', value: '31 operational nodes' },
    { label: 'n8n integration checks', value: '12 passed · fixture providers' },
    { label: 'Unit / adapter checks', value: '18 passed' },
    { label: 'Delivery boundary', value: 'Ready for publishing; no social posts' },
  ],
  proof: [
    'The portfolio walkthrough exposes approval, rejection, duplicate and failure paths without connecting to a private n8n editor.',
    'Saved local evidence records 12 n8n integration scenarios; those counts are labelled as saved evidence until refreshed.',
  ],
  limitations: [
    'External AI, Notion and Telegram providers are simulated by default.',
    'The public walkthrough illustrates the workflow; it is not connected to Hari’s local n8n or SQLite services.',
    'No social content is posted by the public demo.',
  ],
  stack: ['n8n', 'Node.js', 'SQLite', 'HTTP APIs', 'Human approval', 'OpenAI adapter', 'Notion adapter', 'Telegram adapter'],
  cover: { src: '/images/projects/contentops-n8n/showcase.webp', alt: 'ContentOps interactive walkthrough: a sample draft and its decision trail awaiting human review', width: 1600, height: 1000 },
  gallery: [
    { src: '/images/projects/contentops-n8n/architecture.svg', alt: 'ContentOps architecture: n8n validation, review and delivery with a local Node.js and SQLite service', width: 1600, height: 1000 },
  ],
  links: [
    { label: 'Explore interactive walkthrough', href: '/demo/contentops' },
    { label: 'Download source package', href: '/downloads/contentops/contentops-starter.tgz' },
    { label: 'Read setup guide', href: '/downloads/contentops/README.md' },
    { label: 'Integration test evidence', href: '/downloads/contentops/e2e-report.json' },
  ],
}
