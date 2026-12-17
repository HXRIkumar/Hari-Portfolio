// Lighthouse medians for a route.
//   node scripts/perf/lighthouse.mjs [url=http://localhost:3001/] [runs=3] [preset=mobile|desktop]
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const url = process.argv[2] ?? 'http://localhost:3001/'
const runs = Number(process.argv[3] ?? 3)
const preset = process.argv[4] ?? 'mobile'
const out = path.join(os.tmpdir(), `lh-${process.pid}.json`)
const rows = []
for (let i = 0; i < runs; i++) {
  execFileSync('npx', ['lighthouse', url, ...(preset === 'desktop' ? ['--preset=desktop'] : []), '--quiet',
    '--chrome-flags=--headless=new', '--output=json', `--output-path=${out}`], { stdio: 'ignore' })
  const r = JSON.parse(fs.readFileSync(out, 'utf8'))
  rows.push({
    perf: Math.round(r.categories.performance.score * 100),
    a11y: Math.round(r.categories.accessibility.score * 100),
    bp: Math.round(r.categories['best-practices'].score * 100),
    seo: Math.round(r.categories.seo.score * 100),
    fcp: r.audits['first-contentful-paint'].numericValue,
    lcp: r.audits['largest-contentful-paint'].numericValue,
    tbt: r.audits['total-blocking-time'].numericValue,
    cls: r.audits['cumulative-layout-shift'].numericValue,
  })
}
const median = (k) => rows.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(rows.length / 2)]
console.log(JSON.stringify({ url, preset, runs, perf: rows.map((r) => r.perf),
  median: { perf: median('perf'), a11y: median('a11y'), bp: median('bp'), seo: median('seo'),
    fcpMs: Math.round(median('fcp')), lcpMs: Math.round(median('lcp')), tbtMs: Math.round(median('tbt')), cls: +median('cls').toFixed(3) } }))
