import { EVIDENCE, PROJECTS, SCOPES, type Evidence, type ProjectSlug, type Scope } from './evidence'

/**
 * Local ranked lookup: weighted word matches with rare words counting for more, whole-phrase aliases,
 * and a small allowance for typos. The collection is about twenty records, so this takes well under a
 * millisecond and needs no embeddings; e2e/ask.spec.ts holds the questions it has to get right.
 */
const STOP = new Set(
  'a an and are as at be been by can could did do does for from give had has have he her him his hari how i if in into is it its k like me more most my of on or our please s she show so tell than that the their them then there they this to us vs was we were what when which who will with would you your'.split(' '),
)
const SAME: Record<string, string> = {
  finetuned: 'finetune', finetuning: 'finetune', hallucinations: 'hallucinate', hallucination: 'hallucinate',
  hiring: 'hire', recruit: 'hire', invoicing: 'invoice', evals: 'eval', evaluation: 'eval', evaluate: 'eval', evaluated: 'eval',
  shipped: 'ship', shipping: 'ship', deployed: 'deploy', deployment: 'deploy', tires: 'tyre', tire: 'tyre',
}

export const normalise = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/fine[\s\u2010\u2011-]*tun(e|ed|ing)/g, 'finetune')
    .replace(/[’']s\b/g, '')
    .replace(/[^a-z0-9&.%\s-]/g, ' ')
    .replace(/[.-](?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

function stem(w: string): string {
  if (SAME[w]) return SAME[w]
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3)
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}
const words = (s: string) =>
  normalise(s)
    .split(/[\s-]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem)

interface Indexed {
  e: Evidence
  w: Map<string, number>
  phrases: string[]
}
const INDEX: Indexed[] = EVIDENCE.map((e) => {
  const w = new Map<string, number>()
  const add = (text: string | undefined, weight: number) => {
    for (const t of words(text ?? '')) w.set(t, Math.max(w.get(t) ?? 0, weight))
  }
  add([e.answer, e.metric, e.baseline, e.sample].join(' '), 1)
  add(e.title, 2.5)
  for (const a of e.aliases) add(a, normalise(a).includes(' ') ? 1.5 : 3)
  return { e, w, phrases: e.aliases.map(normalise).filter((a) => a.includes(' ')) }
})
const DF = new Map<string, number>()
for (const { w } of INDEX) for (const t of w.keys()) DF.set(t, (DF.get(t) ?? 0) + 1)
const idf = (t: string) => Math.log(1 + INDEX.length / (DF.get(t) ?? INDEX.length))

/** Edit distance with swaps, given up once it passes `max`. */
function near(a: string, b: string, max: number): boolean {
  if (Math.abs(a.length - b.length) > max) return false
  let two: number[] = []
  let one = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(one[j]! + 1, row[j - 1]! + 1, one[j - 1]! + c)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j]!, two[j - 2]! + 1)
    }
    two = one
    one = row
  }
  return one[b.length]! <= max
}
function known(t: string): string | null {
  if (DF.has(t)) return t
  if (t.length < 5) return null
  for (const v of DF.keys()) if (v.length >= 4 && v[0] === t[0] && near(t, v, t.length >= 8 ? 2 : 1)) return v
  return null
}

/** The projects a question names, typos included. */
export function namedProjects(q: string): ProjectSlug[] {
  const ts = words(q)
  const joined = ts.join('')
  return PROJECTS.filter((p) => joined.includes(p) || ts.some((t) => t === p || (p.length >= 6 && t.length >= 5 && near(t, p, 2))))
}

export interface Hit {
  e: Evidence
  score: number
}
const FLOOR = 2.6

export function searchPortfolio(query: string, scope: Scope = 'all', limit = 4): Hit[] {
  const text = ` ${normalise(query)} `
  const terms = [...new Set(words(query).map(known).filter((t): t is string => t !== null))]
  const named = namedProjects(query)
  const hireIntent = /\bhir(e|ing)\b|\brecruit|\bstand out\b|\bstrengths?\b|\bright (person|fit|candidate)\b|\bgood fit\b/.test(text)
  const hits: Hit[] = []
  for (const { e, w, phrases } of INDEX) {
    if (scope !== 'all' && e.scope !== scope) continue
    let score = 0
    for (const t of terms) score += (w.get(t) ?? 0) * idf(t)
    for (const p of phrases) if (text.includes(` ${p} `)) score += 4
    if (e.project && named.includes(e.project)) score += e.metric && e.baseline ? 9 : 7
    if (hireIntent && e.highlight) score = 100 - e.highlight // a hiring question always gets his strongest work, in this order
    if (score >= FLOOR) hits.push({ e, score })
  }
  hits.sort((a, b) => b.score - a.score)
  const best = hits[0]?.score ?? 0
  return hits.filter((h) => h.score >= best * 0.42).slice(0, Math.max(1, Math.min(limit, 6)))
}

export function projectResult(slug: ProjectSlug): Evidence[] {
  return EVIDENCE.filter((e) => e.project === slug)
}

export const isScope = (v: unknown): v is Scope => typeof v === 'string' && (SCOPES as readonly string[]).includes(v)
export const isProject = (v: unknown): v is ProjectSlug => typeof v === 'string' && (PROJECTS as readonly string[]).includes(v)
