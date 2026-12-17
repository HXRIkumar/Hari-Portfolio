/** Short editorial readings of the existing project case studies, not new
 * performance or deployment claims. Project proof and limits remain canonical
 * in projects.ts; the app links each note back to its full case study. */
export interface FieldNote {
  id: string
  projectSlug: string
  topic: string
  title: string
  summary: string
  principle: string
  sections: readonly { heading: string; body: string }[]
  boundary: string
}

export const fieldNotes: readonly FieldNote[] = [
  {
    id: 'accept-before-broadcast',
    projectSlug: 'pulsepoll',
    topic: 'Realtime systems',
    title: 'A live vote needs a durable home.',
    summary: 'Why the acceptance boundary comes before the animation.',
    principle: 'Store the decision. Then tell the room.',
    sections: [
      {
        heading: 'The tension',
        body: 'A poll should feel immediate, but a moving chart is not proof that a vote was saved. Publishing first can show a vote that never commits. Writing and publishing separately leaves a gap if the process stops between them.',
      },
      {
        heading: 'The decision',
        body: 'PulsePoll accepts a vote only after MongoDB commits the ballot, updated totals and an outbox event in one transaction. A relay then applies the versioned snapshot to Redis and fans it out to connected viewers.',
      },
      {
        heading: 'What happens after a disconnect?',
        body: 'The client replaces its view from a durable, versioned snapshot. It does not assume it received every live event. Redis makes delivery fast; it is not the source of truth for accepting a vote.',
      },
    ],
    boundary:
      'One vote per browser is abuse friction, not proof of one vote per person. The public demo is not an SLA-backed service.',
  },
  {
    id: 'approval-is-a-record',
    projectSlug: 'contentops-n8n',
    topic: 'Workflow design',
    title: 'Approval is a record, not a button.',
    summary: 'A human decision needs to survive a paused workflow.',
    principle: 'Opening a link must never mean approving a draft.',
    sections: [
      {
        heading: 'The tension',
        body: 'A draft can wait for a reviewer while requests are retried, links expire and services restart. Treating a webhook arrival as approval makes the delivery boundary depend on a message instead of a recorded decision.',
      },
      {
        heading: 'The decision',
        body: 'ContentOps persists a single-use human decision before resuming the authenticated n8n Wait. The next step reads that stored decision. A final check blocks rejected, expired or unapproved content before it can be marked ready.',
      },
      {
        heading: 'The failure path matters too',
        body: 'Atomic request claims and known-success receipts suppress duplicate effects. The local checks include approval with edits, rejection, retry recovery and malformed output—not only a successful first run.',
      },
    ],
    boundary:
      'The public walkthrough is an illustration with simulated providers. It is not connected to a private n8n instance and does not publish social posts.',
  },
  {
    id: 'evidence-before-confidence',
    projectSlug: 'leadscout',
    topic: 'Grounded AI',
    title: 'An attractive claim still needs a source.',
    summary: 'Why a research tool should be willing to return less.',
    principle: 'If the quote cannot be recovered, drop the claim.',
    sections: [
      {
        heading: 'The tension',
        body: 'A polished research brief can make a weak diagnosis look convincing. A score or confident paragraph is not a substitute for a statement that a reader can inspect in its original context.',
      },
      {
        heading: 'The decision',
        body: 'LeadScout checks candidate signals against the text it actually fetched. Its verifier tolerates limited formatting damage, then recovers the exact source substring. Unmatched claims are dropped and logged.',
      },
      {
        heading: 'Keep the output inspectable',
        body: 'Standalone HTML and Markdown reports carry the source quote and URL with each displayed claim. Deterministic research and report-generation paths also keep the local tool useful without a paid model key.',
      },
    ],
    boundary:
      'This is a local, single-operator CLI, not a hosted multi-user service. Its small evaluation set was also used to tune the rules; no broad accuracy claim follows from it.',
  },
  {
    id: 'fallback-is-product',
    projectSlug: 'retailiq',
    topic: 'Product reliability',
    title: 'The fallback is part of the product.',
    summary: 'A useful campaign workspace should survive an unavailable model.',
    principle: 'Ground the draft. Show the basis. Keep a safe alternative.',
    sections: [
      {
        heading: 'The tension',
        body: 'A retention tool needs useful campaign drafts, but a model can be unavailable or produce an output the product should not trust. A blank screen is not the only alternative to accepting that output.',
      },
      {
        heading: 'The decision',
        body: 'RetailIQ generates campaigns server-side against segment statistics, with “what the model sees” visible in the interface. Input validation and output screening sit around generation; flagged or unavailable outputs fall back to vetted templates.',
      },
      {
        heading: 'Make the numbers legible',
        body: 'Computed figures carry a provenance line: source, basis and timestamp. Demo data is disclosed so someone evaluating the interface can distinguish a working product flow from evidence of real merchant outcomes.',
      },
    ],
    boundary:
      'The dashboard uses 200 seeded demo customers. These figures are not paid-client results, and the model action was not executed during the recorded portfolio verification.',
  },
  {
    id: 'honest-empty-state',
    projectSlug: 'talentgraph-ai',
    topic: 'AI evaluation',
    title: 'Sometimes the right answer is “not enough”.',
    summary: 'A blank résumé should not produce a confident skill profile.',
    principle: 'An honest empty state is a successful outcome.',
    sections: [
      {
        heading: 'The failure that shaped the work',
        body: 'An early TalentGraph version could produce skills for a blank PDF and interpret words like “Go” in ordinary prose as programming skills. The interface looked complete while its evidence was missing.',
      },
      {
        heading: 'The decision',
        body: 'A content-sufficiency gate returns an insufficient-content state for blank, unreadable or non-résumé input. Ambiguous single-token matches need corroboration. Extracted skills must be grounded in the résumé text.',
      },
      {
        heading: 'Make the explanation accountable',
        body: 'Scores use explicit weighted sums so their contributors can be shown directly. The language model phrases the rationale rather than inventing new factors, and an adversarial harness includes blank, unrelated and sparse inputs.',
      },
    ],
    boundary:
      'This is open-source project evidence, not an audited hiring product or a claim of fair outcomes in real recruitment. No public interactive deployment is currently linked.',
  },
  {
    id: 'smaller-agent-context',
    projectSlug: 'aura-agentic-preprocessor',
    topic: 'Privacy boundaries',
    title: 'Give the agent less to see.',
    summary: 'Separate reasoning about a dataset from access to its raw rows.',
    principle: 'Constrain the context before asking for intelligence.',
    sections: [
      {
        heading: 'The tension',
        body: 'Preprocessing needs knowledge of a dataset, but sending raw rows to a language model expands the exposure of sensitive information. More context is not automatically a better architecture.',
      },
      {
        heading: 'The decision',
        body: 'AURA places a sanitizer between raw data and the planner. The agent reasons over statistical metadata such as column types and missing counts while a bounded LangGraph loop selects and executes preprocessing tools.',
      },
      {
        heading: 'Bound the autonomy',
        body: 'A small validated toolset and a hard step limit make the planning loop inspectable. The boundary is a design decision that still needs verification in the code and tests, not a promise that an agent is safe by itself.',
      },
    ],
    boundary:
      'The privacy boundary is not a security certification. The benchmark metric is withheld until it is rerun against the exact published version.',
  },
]
