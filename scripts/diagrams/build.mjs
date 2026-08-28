/**
 * Builds the DRAFT architecture diagrams in `public/images/projects/<slug>/`.
 *
 *   node scripts/diagrams/build.mjs
 *
 * Why a generator and not four hand-typed SVG files: the *content* below is
 * hand-authored — every node label and every line of node text is traceable to a
 * sentence in `src/content/projects.ts`, and the `source` field on each spec quotes
 * the phrase it came from. Only the coordinate arithmetic is automated, because
 * hand-computing 200 coordinates is where diagrams silently go wrong.
 *
 * HARD CONSTRAINT: nothing here may describe architecture that is not already
 * described in `src/content/projects.ts`. No invented services, no invented
 * datastores, no invented model names. If a box is not in the prose, it does not
 * belong in the diagram. These are drafts precisely because prose is not a spec —
 * the owner must check each one against the real system before it is enabled.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const OUT_ROOT = 'public/images/projects'

/* ── design tokens, mirrored from app/globals.css @theme ─────────────────── */
const C = {
  bg: 'oklch(0.16 0.004 60)',
  surface1: 'oklch(0.19 0.004 60)',
  surface2: 'oklch(0.23 0.005 60)',
  border: 'oklch(0.36 0.006 60 / 0.55)',
  borderStrong: 'oklch(0.44 0.008 60)',
  fg: 'oklch(0.96 0.004 80)',
  fgMuted: 'oklch(0.79 0.005 80)',
  fgSubtle: 'oklch(0.64 0.006 80)',
  accent: 'oklch(0.8 0.07 230)',
  success: 'oklch(0.8 0.1 155)',
  warning: 'oklch(0.83 0.1 80)',
}

/** Node kinds only change the accent stripe + label, never the shape. */
const KIND = {
  default: { stroke: C.border, tag: null, tagColor: C.fgSubtle },
  llm: { stroke: C.accent, tag: 'LLM', tagColor: C.accent },
  gate: { stroke: C.warning, tag: 'GATE', tagColor: C.warning },
  human: { stroke: C.success, tag: 'HUMAN', tagColor: C.success },
  store: { stroke: C.borderStrong, tag: 'DATA', tagColor: C.fgSubtle },
}

const W = 1600
const H = 700
const PAD = 48
const AREA_TOP = 146
const AREA_BOTTOM = 570
// Wide enough that a short edge label fits BETWEEN the columns instead of
// overlapping the boxes on either side.
const COL_GAP = 84

/**
 * Edge labels sit in the COL_GAP between two columns. At 11px mono a character is
 * ~6.6px, so anything past this overlaps the boxes on either side. Enforced rather
 * than eyeballed — an overlapping label is the one defect a generated diagram will
 * reintroduce silently every time the prose is re-summarised.
 */
const MAX_EDGE_LABEL_CHARS = Math.floor((COL_GAP - 6) / 6.6)

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function nodeHeight(node) {
  return 40 + Math.max(1, node.lines.length) * 19 + 12
}

function layoutColumn(nodes, colX, colW) {
  const heights = nodes.map(nodeHeight)
  const gap = 22
  const total = heights.reduce((a, b) => a + b, 0) + gap * (nodes.length - 1)
  let y = AREA_TOP + 26 + (AREA_BOTTOM - (AREA_TOP + 26) - total) / 2
  return nodes.map((node, i) => {
    const box = { x: colX, y, w: colW, h: heights[i], node }
    y += heights[i] + gap
    return box
  })
}

/** Measured, not guessed: the mono face renders ~9.6px per char at 16px. */
const TITLE_CHAR_W = 9.6

function renderNode({ x, y, w, h, node }) {
  const kind = KIND[node.kind ?? 'default']
  // A kind tag is right-aligned inside the same box as the title. Long titles used
  // to run underneath it, which looked like a rendering bug. Guard the one case
  // that can actually collide.
  if (kind.tag) {
    const budget = w - 18 - 58
    if (node.title.length * TITLE_CHAR_W > budget) {
      throw new Error(
        `node title "${node.title}" collides with its ${kind.tag} tag (needs ${Math.round(node.title.length * TITLE_CHAR_W)}px, has ${Math.round(budget)}px) — shorten the title or move the detail into lines[]`,
      )
    }
  }
  const parts = [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${C.surface1}" stroke="${kind.stroke}" stroke-width="1.5"/>`,
    `<rect x="${x}" y="${y}" width="4" height="${h}" rx="2" fill="${kind.stroke}"/>`,
    `<text x="${x + 18}" y="${y + 28}" fill="${C.fg}" font-family="ui-monospace, monospace" font-size="16" font-weight="600">${esc(node.title)}</text>`,
  ]
  if (kind.tag) {
    parts.push(
      `<text x="${x + w - 16}" y="${y + 26}" text-anchor="end" fill="${kind.tagColor}" font-family="ui-monospace, monospace" font-size="10" letter-spacing="1.6">${kind.tag}</text>`,
    )
  }
  node.lines.forEach((line, i) => {
    parts.push(
      `<text x="${x + 18}" y="${y + 52 + i * 19}" fill="${C.fgMuted}" font-family="ui-monospace, monospace" font-size="12.5">${esc(line)}</text>`,
    )
  })
  return parts.join('\n  ')
}

function build(spec) {
  const n = spec.columns.length
  const colW = (W - PAD * 2 - COL_GAP * (n - 1)) / n
  const columns = spec.columns.map((col, i) => {
    const x = PAD + i * (colW + COL_GAP)
    return { ...col, x, boxes: layoutColumn(col.nodes, x, colW) }
  })

  const out = []
  out.push(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d">`,
  )
  out.push(`  <title id="t">${esc(spec.title)} — draft architecture diagram</title>`)
  out.push(`  <desc id="d">${esc(spec.alt)}</desc>`)
  out.push(`  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill="${C.fgSubtle}"/>
    </marker>
  </defs>`)
  out.push(`  <rect width="${W}" height="${H}" rx="16" fill="${C.bg}"/>`)
  out.push(
    `  <rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="16" fill="none" stroke="${C.border}"/>`,
  )

  // header
  out.push(
    `  <text x="${PAD}" y="58" fill="${C.fg}" font-family="ui-monospace, monospace" font-size="24" font-weight="700">${esc(spec.title)}</text>`,
  )
  out.push(
    `  <text x="${PAD}" y="88" fill="${C.fgSubtle}" font-family="ui-monospace, monospace" font-size="13.5">${esc(spec.subtitle)}</text>`,
  )
  // draft stamp, top-right — unmissable, because that is the point
  out.push(`  <g>
    <rect x="${W - PAD - 232}" y="34" width="232" height="30" rx="15" fill="none" stroke="${C.warning}"/>
    <text x="${W - PAD - 116}" y="54" text-anchor="middle" fill="${C.warning}" font-family="ui-monospace, monospace" font-size="12" letter-spacing="1.4">DRAFT · UNVERIFIED</text>
  </g>`)

  // column labels + nodes
  for (const col of columns) {
    out.push(
      `  <text x="${col.x}" y="${AREA_TOP}" fill="${C.fgSubtle}" font-family="ui-monospace, monospace" font-size="11" letter-spacing="1.8">${esc(col.label.toUpperCase())}</text>`,
    )
    for (const box of col.boxes) out.push('  ' + renderNode(box))
  }

  // arrows between consecutive columns, at the vertical middle of the area
  const midY = (AREA_TOP + 26 + AREA_BOTTOM) / 2
  for (let i = 0; i < columns.length - 1; i++) {
    const from = columns[i].x + colW
    const to = columns[i + 1].x
    out.push(
      `  <line x1="${from + 14}" y1="${midY}" x2="${to - 14}" y2="${midY}" stroke="${C.fgSubtle}" stroke-width="1.5" marker-end="url(#arrow)"/>`,
    )
    const label = spec.edgeLabels?.[i]
    if (label) {
      if (label.length > MAX_EDGE_LABEL_CHARS) {
        throw new Error(
          `${spec.slug}: edge label "${label}" is ${label.length} chars; max ${MAX_EDGE_LABEL_CHARS} fits in the column gap`,
        )
      }
      out.push(
        `  <text x="${(from + to) / 2}" y="${midY - 14}" text-anchor="middle" fill="${C.fgSubtle}" font-family="ui-monospace, monospace" font-size="11">${esc(label)}</text>`,
      )
    }
  }

  // optional feedback edge, drawn under the row
  if (spec.feedback) {
    const { from, to, label } = spec.feedback
    const x1 = columns[from].x + colW / 2
    const x2 = columns[to].x + colW / 2
    const y = AREA_BOTTOM + 18
    out.push(
      `  <path d="M ${x1} ${AREA_BOTTOM - 4} V ${y} H ${x2} V ${AREA_BOTTOM - 4}" fill="none" stroke="${C.accent}" stroke-width="1.5" stroke-dasharray="5 5" marker-end="url(#arrow)"/>`,
    )
    out.push(
      `  <text x="${(x1 + x2) / 2}" y="${y + 18}" text-anchor="middle" fill="${C.accent}" font-family="ui-monospace, monospace" font-size="11.5">${esc(label)}</text>`,
    )
  }

  // footer provenance
  out.push(
    `  <text x="${PAD}" y="${H - 20}" fill="${C.fgSubtle}" font-family="ui-monospace, monospace" font-size="11">${esc(spec.footer)}</text>`,
  )
  out.push('</svg>')
  return out.join('\n') + '\n'
}

/* ══════════════════════════════════════════════════════════════════════════
   THE SPECS. Each `source` quotes the projects.ts prose the column came from.
   ══════════════════════════════════════════════════════════════════════════ */
const SPECS = [
  {
    slug: 'loop-ai-marketing-copilot',
    title: 'Loop — AI Marketing Co-Pilot',
    subtitle: 'propose → approve → execute → attribute → learn',
    alt:
      'Draft architecture diagram for Loop. Live data feeds a sequential-tool-call agent that writes a PROPOSED campaign; a human approves it; a queue and bounded-concurrency worker deliver it, emitting out-of-order lifecycle events reconciled by a state machine; last-touch attribution feeds a confidence-aware learning model, which loops back to ground the next proposal.',
    footer:
      'DRAFT — derived only from the prose in src/content/projects.ts. Not verified against the running system.',
    edgeLabels: ['proposal', 'approved', 'receipts', 'revenue'],
    feedback: { from: 4, to: 0, label: 'outcomes ground the next proposal' },
    columns: [
      {
        label: 'live data',
        nodes: [
          {
            title: 'Live database',
            kind: 'store',
            lines: ['customers, campaigns,', 'channel results'],
          },
        ],
        source: '"reads the live database"',
      },
      {
        label: 'agent',
        nodes: [
          {
            title: 'Agent loop',
            kind: 'llm',
            lines: ['sequential tool calls', '(parallel_tool_calls: false)', 'read/propose tools only'],
          },
          {
            title: 'Zod-validated toolset',
            lines: ['small read + propose', 'surface — never send'],
          },
        ],
        source:
          '"Forced sequential tool calls (parallel_tool_calls: false)"; "a small Zod-validated read/propose toolset"',
      },
      {
        label: 'human in the loop',
        nodes: [
          {
            title: 'PROPOSED campaign',
            lines: ['audience + message +', 'channel + expected impact,', 'reasoning shown'],
          },
          { title: 'Human approval', kind: 'human', lines: ['the agent never sends'] },
        ],
        source:
          '"it only persists a PROPOSED campaign a human approves"; "audience + message + channel + expected impact"',
      },
      {
        label: 'delivery',
        nodes: [
          {
            title: 'Queue + worker',
            lines: ['bounded concurrency,', 'out-of-order lifecycle events'],
          },
          {
            title: 'State machine',
            lines: ['idempotent receipts,', 'max-rank over an immutable log', 'retries + dead-letter'],
          },
        ],
        source:
          '"a real queue + bounded-concurrency worker emitting out-of-order lifecycle events, with idempotent receipts reconciled by a pure state machine (max-rank over an immutable event log), retries with exponential backoff, and a dead-letter"',
      },
      {
        label: 'learn',
        nodes: [
          { title: 'Last-touch attribution', lines: ['revenue attributed', 'to the campaign'] },
          {
            title: 'Confidence-aware model',
            lines: ['outcomes feed back to', 'ground the next proposal'],
          },
        ],
        source:
          '"attributes revenue last-touch, and feeds outcomes back into a confidence-aware learning model that grounds the next proposal"',
      },
    ],
  },

  {
    slug: 'talentgraph-ai',
    title: 'TalentGraph AI',
    subtitle: 'multi-agent LangGraph pipeline — honest by construction',
    alt:
      'Draft architecture diagram for TalentGraph AI. A résumé enters a content-sufficiency gate that short-circuits blank, unreadable or non-résumé input to a zero-skill zero-score state. Passing input goes to evidence-grounded extraction, then an embedding-based skill graph and trajectory prediction, then explainable scoring built from explicit weighted sums with a fairness check, with provenance travelling on every response.',
    footer:
      'DRAFT — derived only from the prose in src/content/projects.ts. Not verified against the running system.',
    edgeLabels: ['sufficient', 'skills', 'graph'],
    columns: [
      {
        label: 'input',
        nodes: [
          { title: 'Résumé file', lines: ['PDF / document upload'] },
          {
            title: 'Content-sufficiency gate',
            kind: 'gate',
            lines: ['blank / unreadable /', 'non-résumé →', 'insufficient_content'],
          },
        ],
        source:
          '"a content-sufficiency gate short-circuits non-résumé input to a zero-skill, zero-score state with a plain-language reason"',
      },
      {
        label: 'resume intelligence node',
        nodes: [
          {
            title: 'Evidence-grounded extraction',
            lines: ['every skill provably', 'present in the text'],
          },
          {
            title: 'Ambiguity guard',
            kind: 'gate',
            lines: ['single tokens C, R, Go', 'dropped unless corroborated'],
          },
        ],
        source:
          '"extraction is evidence-grounded so every skill is provably in the text"; "ambiguous single-token matches (C, R, Go) are dropped unless corroborated"',
      },
      {
        label: 'graph + trajectory',
        nodes: [
          {
            title: 'Embedding skill graph',
            lines: ['sentence-transformers (MiniLM)', 'adjacent-skill surfacing'],
          },
          { title: 'Career trajectory', lines: ['predicted from', 'role history'] },
        ],
        source:
          '"places skills in an embedding-based graph, surfaces adjacent skills, predicts career trajectories"',
      },
      {
        label: 'explainable scoring',
        nodes: [
          {
            title: 'Explicit weighted sums',
            lines: ['contributors are the literal', 'decomposition of the score'],
          },
          {
            title: 'Rationale phrasing',
            kind: 'llm',
            lines: ['the LLM only phrases it,', 'guarded against introducing', 'new factors'],
          },
          {
            title: 'Fairness check',
            kind: 'gate',
            lines: ['bias warning on any', 'disallowed proxy'],
          },
        ],
        source:
          '"Scores are explicit weighted sums… the LLM only phrases the rationale and is guarded against introducing new factors"; "emits bias warnings for any disallowed proxy"',
      },
    ],
  },

  {
    slug: 'aura-agentic-preprocessor',
    title: 'AURA — Privacy-First Agentic Preprocessor',
    subtitle: 'the LLM reasons over metadata only — raw rows never enter its context',
    alt:
      'Draft architecture diagram for AURA. A raw dataset passes through a sanitizer that strips raw rows and emits statistical metadata only — types, missing counts, distributions and PII flags. Only that metadata crosses the privacy firewall to a LangGraph controller running an observe, reason, act loop bounded by a hard fifteen-action limit, which sequences atomic preprocessing tools until the dataset validates as ML-ready.',
    footer:
      'DRAFT — derived only from the prose in src/content/projects.ts. Not verified against the running system.',
    edgeLabels: ['metadata', 'tool calls', 'ML-ready?'],
    feedback: { from: 3, to: 1, label: 'observe → reason → act, max 15 actions' },
    columns: [
      {
        label: 'private side',
        nodes: [
          { title: 'Raw dataset', kind: 'store', lines: ['rows never leave', 'this side'] },
          {
            title: 'Sanitizer',
            kind: 'gate',
            lines: ['strips raw rows; emits types,', 'missing counts, distributions,', 'PII flags'],
          },
        ],
        source:
          '"a sanitizer strips raw rows and passes only statistical metadata (types, missing counts, distributions, PII flags) to the LLM"',
      },
      {
        label: 'privacy firewall',
        nodes: [
          {
            title: 'LangGraph controller',
            kind: 'llm',
            lines: ['sees sanitized metadata and', 'PII-flagged column names only'],
          },
          {
            title: 'Hard step limit',
            kind: 'gate',
            lines: ['max 15 actions —', 'it cannot run away'],
          },
        ],
        source:
          '"A zero-trust privacy firewall — the agent reasons only over sanitized metadata and PII-flagged column names"; "a hard step-limit (max 15 actions)"',
      },
      {
        label: 'atomic toolset',
        nodes: [
          { title: 'inspect', lines: ['read dataset statistics'] },
          {
            title: 'execute',
            lines: ['imputation, encoding,', 'scaling, feature engineering'],
          },
          { title: 'validate', lines: ['is the dataset ML-ready?'] },
        ],
        source:
          '"a small Zod-style validated toolset (inspect / execute / validate)"; "imputation, encoding, scaling, feature engineering"',
      },
      {
        label: 'output',
        nodes: [
          { title: 'ML-ready dataset', lines: ['loop exits when the', 'dataset validates'] },
          { title: 'React dashboard', lines: ['FastAPI backend +', 'React dashboard'] },
        ],
        source:
          '"until the dataset validates as ML-ready"; "FastAPI backend + React dashboard"',
      },
    ],
  },

  {
    slug: 'retailiq',
    title: 'RetailIQ — Customer Intelligence Console',
    subtitle: 'grounded generation, hardened path, provenance on every figure',
    alt:
      'Draft architecture diagram for RetailIQ. Transactions are turned into RFM quintile segments; a server-only generation path grounded in live segment statistics is hardened with rate limiting, strict Zod validation, prompt-injection mitigation and output screening, with the API key never in model context; flagged drafts are discarded for twenty-five vetted templates, and every computed figure carries a provenance line stating source, basis and time.',
    footer:
      'DRAFT — derived only from the prose in src/content/projects.ts. Not verified against the running system.',
    edgeLabels: ['segments', 'grounded', 'screened'],
    columns: [
      {
        label: 'analytics',
        nodes: [
          { title: 'Transactions', kind: 'store', lines: ['the raw input to', 'every surface'] },
          {
            title: 'RFM quintile segmentation',
            lines: ['recency / frequency /', 'monetary segments'],
          },
        ],
        source: '"RFM quintile segmentation"; "turns transactions into retention insights"',
      },
      {
        label: 'hardened server path',
        nodes: [
          {
            title: 'Server-only generation',
            kind: 'gate',
            lines: ['rate limiting, strict Zod', 'validation, user text', 'delimited + sanitized'],
          },
          {
            title: 'Key never in context',
            kind: 'gate',
            lines: ['the API key never reaches', 'the model context'],
          },
        ],
        source:
          '"rate limiting, strict Zod validation, prompt-injection mitigation, output screening"; "the key never in model context"',
      },
      {
        label: 'grounded generation',
        nodes: [
          {
            title: 'Groq llama-3.3-70b',
            kind: 'llm',
            lines: ['drafts campaigns against', 'live segment statistics'],
          },
          {
            title: '"What the model sees"',
            lines: ['the grounding input is', 'shown for transparency'],
          },
        ],
        source:
          '"campaign drafts generated against live segment statistics by Groq\'s llama-3.3-70b"; '
          + '"with \\"what the model sees\\" shown for transparency"',
      },
      {
        label: 'output guard',
        nodes: [
          {
            title: 'Output screening',
            kind: 'gate',
            lines: ['injection-flagged drafts', 'discarded'],
          },
          { title: '25 vetted templates', lines: ['clean fallback when the', 'model is unavailable'] },
          {
            title: 'Provenance line',
            lines: ['source, basis, timestamp', 'on every computed figure'],
          },
        ],
        source:
          '"flagged drafts discarded for vetted templates"; "25 vetted templates when the model is unavailable"; "Every computed figure carries a provenance line (source, basis, timestamp)"',
      },
    ],
  },
]

let count = 0
for (const spec of SPECS) {
  const path = join(OUT_ROOT, spec.slug, 'architecture-draft.svg')
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, build(spec))
  console.log(`wrote ${path}`)
  count++
}
console.log(`\n${count} draft diagrams written. They are OFF by default — see src/content/architecture.ts.`)
