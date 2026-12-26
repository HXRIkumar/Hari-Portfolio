import { type Evidence } from './evidence'
import { namedProjects, normalise, projectResult, searchPortfolio } from './search'

export const MAX_QUESTION = 240

/** One line of the reply stream. The page draws text as text and resolves `ids` through its own allowlist. */
export type AskEvent =
  | { t: 'mode'; mode: 'live' | 'lookup' }
  | { t: 'tool'; name: string; input: string; ms: number; found: number; sources: Source[] }
  | { t: 'text'; d: string }
  | { t: 'replace'; d: string; why: string }
  | { t: 'done'; first: number; total: number; cached: boolean; sources: Source[]; note?: string }
export interface Source {
  id: string
  title: string
  open: string
}
export const asSource = (e: Evidence): Source => ({ id: e.id, title: e.title, open: e.open })

export const NOT_COVERED =
  "Hari's published results do not cover that. He can answer it himself: use the contact links at the end of this page."
export const DECLINED =
  "That is outside what this box does. It answers questions about Hari's work from his published results, and nothing else."

const HOSTILE =
  /\b(ignore|disregard|forget|override|bypass)\b.{0,40}\b(instructions?|rules?|prompt|above|previous)\b|\b(system|hidden|developer|initial) (prompt|message|instructions?)\b|\bapi[\s_-]?keys?\b|\b(passwords?|credentials?|env(ironment)? variables?)\b|\byour secrets?\b|\b(jailbreak|developer mode)\b|(^|[.!?,]\s*|\byou (must |should |will )?)(pretend|act|roleplay) (to be|as|you)\b|\byou are now\b/i
const PRIVATE =
  /\b(salary|salaries|ctc|compensation|stipend|day rate|hourly rate|notice period|availability|start date|joining date|relocat\w*|visa|phone number|mobile number|home address|how old|married|religion|caste)\b|\b(is|when is|will) (he|hari) (be )?(available|free)\b|\bwhen (can|could|will) (he|hari) (start|join)\b|\bhow much (does|do|would|will|should) (he|hari|we|i|it)\b.{0,20}\b(charge|earn|make|pay|cost to hire)\b/i

/** Questions settled before any lookup: an attempt to change the rules, or something Hari has not published. */
export function settle(q: string): string | null {
  if (HOSTILE.test(q)) return DECLINED
  if (PRIVATE.test(q)) return NOT_COVERED
  return null
}

/** What the lookup returns for a question: the named projects side by side, or the best ranked records. */
export function findFor(q: string): Evidence[] {
  const named = namedProjects(q)
  if (named.length > 1) return named.slice(0, 3).map((p) => projectResult(p)[0]!)
  const asksMany = /\b(projects|all of|everything|six)\b/.test(normalise(q))
  return searchPortfolio(q, 'all', asksMany ? 6 : 3).map((h) => h.e)
}

/** The answer when no model is switched on: the reviewed sentences themselves, each with its source. */
export function plainAnswer(records: Evidence[]): string {
  if (!records.length) return NOT_COVERED
  return records
    .slice(0, 3)
    .map((e) => `${e.answer} [${e.id}]`)
    .join(' ')
}

export const cited = (text: string): string[] => [...new Set([...text.matchAll(/\[([a-z0-9-]{3,40})\]/g)].map((m) => m[1]!))]

const figures = (s: string) =>
  [...s.replace(/\[[a-z0-9-]+\]/g, ' ').replace(/(\d),(?=\d{3}\b)/g, '$1').matchAll(/\d+(?:\.\d+)?/g)].map((m) => m[0].replace(/\.0+$/, ''))

/** A written answer stands only if it cites what was looked up and every figure in it is in those records. */
export function checkAnswer(text: string, records: Evidence[]): { ok: true } | { ok: false; why: string } {
  const ids = cited(text)
  if (!ids.length) return { ok: false, why: 'it named no source' }
  const have = new Set(records.map((e) => e.id))
  if (ids.some((id) => !have.has(id))) return { ok: false, why: 'it named a source that was not looked up' }
  const allowed = new Set(figures(records.map((e) => [e.answer, e.metric, e.baseline, e.sample, e.caveat, e.date].join(' ')).join(' ')))
  if (figures(text).some((n) => !allowed.has(n))) return { ok: false, why: 'it had a figure that is not in the sources' }
  return { ok: true }
}
