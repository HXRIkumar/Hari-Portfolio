// Builds the /work project covers: a zoomed crop of each product's real UI in a
// browser frame on the site's navy, with a per-project glow (the project's
// `accent` in src/content), plus the window alone for the animated card.
//   node scripts/build-covers.mjs
// Sources: 2x captures in assets/covers/ and the existing screenshots in
// public/images/projects/. LeadScout has no UI, so its frame shows the README's
// commands with its measured result as comments.
import sharp from 'sharp'

const W = 1600
const H = 1000
const X = 120 // window left
const Y = 104 // window top; the window bleeds off the bottom edge
const WW = 1360 // window width
const BAR = 40 // window chrome
const R = 18 // corner radius

const covers = [
  { slug: 'retailiq', src: 'assets/covers/retailiq-home@2x.webp', crop: { left: 0, top: 0, width: 2200 }, glow: '#2dd4bf', url: 'retailiq-psi.vercel.app' },
  { slug: 'pulsepoll', src: 'assets/covers/pulsepoll-home@2x.webp', crop: { left: 100, top: 40, width: 2560 }, glow: '#7c5cff', url: 'pulsepoll-live.onrender.com' },
  { slug: 'contentops-n8n', src: 'assets/covers/contentops-home@2x.webp', crop: { left: 100, top: 120, width: 2100 }, glow: '#38bdf8', url: 'contentops · interactive walkthrough' },
  { slug: 'loop-ai-marketing-copilot', src: 'public/images/projects/loop-ai-marketing-copilot/analytics.webp', crop: { left: 236, top: 0, width: 1300 }, glow: '#3b82f6', url: 'loop · analytics' },
  { slug: 'talentgraph-ai', src: 'public/images/projects/talentgraph-ai/skill-graph.webp', crop: { left: 0, top: 0, width: 1440 }, glow: '#10b981', url: 'talentgraph · skill graph', dark: true },
  { slug: 'aura-agentic-preprocessor', src: 'public/images/projects/aura-agentic-preprocessor/cover.webp', crop: { left: 100, top: 95, width: 1200 }, glow: '#a78bfa', url: 'aura · pipeline results' },
  { slug: 'agentproof', src: 'assets/covers/agentproof-draft.webp', crop: { left: 0, top: 0, width: 1440 }, glow: '#fb7185', url: 'hxrikumar.github.io/AgentProof' },
  { slug: 'leadscout', svg: leadscoutTerminal, glow: '#f59e0b', url: 'leadscout · README', dark: true },
]

function background(glow) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <radialGradient id="a" cx="0.12" cy="0" r="0.95"><stop offset="0" stop-color="${glow}" stop-opacity="0.5"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="b" cx="1" cy="1" r="0.75"><stop offset="0" stop-color="${glow}" stop-opacity="0.22"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient>
    <pattern id="d" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill="#fff" fill-opacity="0.07"/></pattern>
    <filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="30"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="#0a1020"/>
  <rect width="${W}" height="${H}" fill="url(#a)"/>
  <rect width="${W}" height="${H}" fill="url(#b)"/>
  <rect width="${W}" height="${H}" fill="url(#d)"/>
  <rect x="${X + 30}" y="${Y + 50}" width="${WW - 60}" height="${H}" rx="${R}" fill="#000" fill-opacity="0.6" filter="url(#s)"/>
</svg>`)
}

function chrome(url, dark) {
  const bg = dark ? '#161d2b' : '#eef1f6'
  const fg = dark ? '#8b95a8' : '#6b7280'
  const pill = dark ? '#0e1420' : '#ffffff'
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${BAR}">
  <rect width="${WW}" height="${BAR}" fill="${bg}"/>
  <circle cx="22" cy="20" r="6" fill="#ff5f57"/><circle cx="42" cy="20" r="6" fill="#febc2e"/><circle cx="62" cy="20" r="6" fill="#28c840"/>
  <rect x="${WW / 2 - 210}" y="9" width="420" height="22" rx="11" fill="${pill}"/>
  <text x="${WW / 2}" y="24.5" text-anchor="middle" font-family="Menlo, monospace" font-size="12" fill="${fg}">${url}</text>
  <rect y="${BAR - 1}" width="${WW}" height="1" fill="#000" fill-opacity="0.12"/>
</svg>`)
}

function leadscoutTerminal(width, height) {
  const lines = [
    ['$ ', 'uv run pytest -q', '#cbd5e1'],
    ['', '# 255 tests, no network, no keys', '#64748b'],
    ['', '', ''],
    ['$ ', 'uv run leadscout brief plausible.io --offline --no-llm', '#cbd5e1'],
    ['', '# 5 pages, 11 verified signals, a 44/100 score; no socket opened', '#64748b'],
    ['', '# every claim carries a verbatim quote and a source URL', '#64748b'],
    ['', '', ''],
    ['$ ', 'uv run leadscout report plausible.io', '#cbd5e1'],
    ['', '# standalone HTML report: no scripts, no fonts', '#64748b'],
    ['', '', ''],
    ['$ ', 'uv run python -m eval', '#cbd5e1'],
    ['', '# 26 hand-labelled pages, 20 expected signals', '#64748b'],
  ]
  const text = lines.map(([p, t, c], i) => `<text x="56" y="${92 + i * 40}" font-family="Menlo, monospace" font-size="24"><tspan fill="#f59e0b">${p.trim()}</tspan><tspan x="${p ? 88 : 56}" fill="${c}">${t}</tspan></text>`).join('')
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="${width}" height="${height}" fill="#0d1117"/>
  ${text}
  <g transform="translate(${width - 470} 520)">
    <rect width="410" height="250" rx="16" fill="#f59e0b" fill-opacity="0.08" stroke="#f59e0b" stroke-opacity="0.35"/>
    <text x="32" y="56" font-family="Menlo, monospace" font-size="18" letter-spacing="2" fill="#fbbf24">EXTRACTION PRECISION</text>
    <text x="32" y="150" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="92" fill="#fde68a">92.3%</text>
    <text x="32" y="206" font-family="Menlo, monospace" font-size="18" fill="#94a3b8">from 10.5% · 12 of 13 correct</text>
  </g>
</svg>`)
}

async function build({ slug, src, svg, crop, glow, url, dark }) {
  const bodyH = H - Y - BAR
  // The crop keeps the frame's aspect, so only its width and top-left are given.
  const area = crop && { ...crop, height: Math.ceil((crop.width * bodyH) / WW) }
  const body = svg
    ? await sharp(svg(WW, bodyH)).png().toBuffer()
    : await sharp(src).extract(area).resize(WW, bodyH).toBuffer()
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${H - Y}"><rect width="${WW}" height="${H - Y + R}" rx="${R}" fill="#fff"/></svg>`)
  const border = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WW}" height="${H - Y}"><rect x="0.5" y="0.5" width="${WW - 1}" height="${H - Y + R}" rx="${R}" fill="none" stroke="#fff" stroke-opacity="0.16"/></svg>`)
  const window = await sharp({ create: { width: WW, height: H - Y, channels: 4, background: '#ffffff' } })
    .composite([
      { input: await sharp(chrome(url, dark)).png().toBuffer(), left: 0, top: 0 },
      { input: body, left: 0, top: BAR },
      { input: mask, blend: 'dest-in' },
      { input: border },
    ])
    .png()
    .toBuffer()
  // The window alone, for the animated card on /work (the page draws glow, radius and shadow).
  await sharp({ create: { width: WW, height: H - Y, channels: 3, background: '#ffffff' } })
    .composite([
      { input: await sharp(chrome(url, dark)).png().toBuffer(), left: 0, top: 0 },
      { input: body, left: 0, top: BAR },
    ])
    .webp({ quality: 84 })
    .toFile(`public/images/projects/${slug}/showcase-window.webp`)
  const out = `public/images/projects/${slug}/showcase.webp`
  await sharp(background(glow)).composite([{ input: window, left: X, top: Y }]).webp({ quality: 84 }).toFile(out)
  console.log(out)
}

for (const cover of covers) await build(cover)
