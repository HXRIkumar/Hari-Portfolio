import OpenAI from 'openai'
import { asSource, cited, findFor, MAX_QUESTION, plainAnswer, settle, type AskEvent, type Source } from '@/ask/answer'
import { byId } from '@/ask/evidence'
import { runLive } from '@/ask/live'
import { recall, remember, takeLiveAnswer, throttle } from '@/ask/limits'
import { normalise } from '@/ask/search'

/**
 * POST /api/ask {q} -> one JSON event per line. The key stays here, on the server.
 * Without OPENAI_API_KEY and OPENAI_MODEL it still looks things up and answers with the reviewed text.
 * Questions are not logged and not stored; OpenAI is asked not to store them either.
 */
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 30

const TIMEOUT = 20_000
/** In five minutes, per visitor: a lookup costs nothing, a model answer does. */
const MAX_QUESTIONS = 40
const MAX_LIVE = 12
const MAX_BODY = 2_000
const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

const liveModel = () => (process.env.OPENAI_API_KEY && process.env.OPENAI_MODEL) || null
const dailyLimit = () => {
  const n = Number(process.env.ASK_DAILY_LIMIT?.trim() || 100) // an empty line in the env file means unset, not zero
  return Number.isInteger(n) && n >= 0 ? n : 100
}
const refuse = (status: number, code: string, extra: Record<string, string> = {}) =>
  Response.json({ error: code }, { status, headers: { ...HEADERS, ...extra } })

/** Tells the page which note to show before anything is sent. Calls no model. */
export function GET() {
  return Response.json({ live: liveModel() !== null }, { headers: HEADERS })
}

interface Kept {
  events: AskEvent[]
  text: string
  sources: Source[]
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin')
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  if (!origin || !host || !URL.canParse(origin) || new URL(origin).host !== host) return refuse(403, 'origin')
  if (!req.headers.get('content-type')?.startsWith('application/json')) return refuse(415, 'type')

  const raw = await req.text().catch(() => '')
  if (raw.length > MAX_BODY) return refuse(413, 'long')
  let q: unknown
  try {
    q = (JSON.parse(raw) as { q?: unknown } | null)?.q
  } catch {
    return refuse(400, 'body')
  }
  if (typeof q !== 'string' || !q.trim()) return refuse(400, 'empty')
  const question = q.trim().replace(/\s+/g, ' ')
  if (question.length > MAX_QUESTION) return refuse(413, 'long')

  const visitor = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  const wait = throttle(visitor, MAX_QUESTIONS)
  if (wait) return refuse(429, 'rate', { 'Retry-After': String(wait) })

  const t0 = performance.now()
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(TIMEOUT)])
  const enc = new TextEncoder()

  const body = new ReadableStream<Uint8Array>({
    async start(out) {
      let first = 0
      let open = true
      const send = (e: AskEvent) => {
        if (!open) return
        if ((e.t === 'text' || e.t === 'replace') && !first) first = performance.now() - t0
        try {
          out.enqueue(enc.encode(JSON.stringify(e) + '\n'))
        } catch {
          open = false // the visitor has gone
        }
      }
      const finish = (text: string, cached = false, note?: string) => {
        const sources = cited(text).flatMap((id) => (byId.has(id) ? [asSource(byId.get(id)!)] : []))
        send({ t: 'done', first, total: performance.now() - t0, cached, sources, ...(note ? { note } : {}) })
        return sources
      }
      const lookup = (note?: string, instead?: string) => {
        const t = performance.now()
        const records = findFor(question)
        send({ t: 'tool', name: 'search_portfolio', input: question, ms: performance.now() - t, found: records.length, sources: records.map(asSource) })
        const text = plainAnswer(records)
        send(instead ? { t: 'replace', d: text, why: instead } : { t: 'text', d: text })
        finish(text, false, note)
      }

      try {
        const fixed = settle(question)
        const model = liveModel()
        if (fixed) {
          send({ t: 'mode', mode: 'lookup' })
          send({ t: 'text', d: fixed })
          finish(fixed)
          return
        }
        if (!model) {
          send({ t: 'mode', mode: 'lookup' })
          lookup()
          return
        }
        const key = `${model}|${normalise(question)}`
        const kept = recall<Kept>(key)
        if (kept) {
          send({ t: 'mode', mode: 'live' })
          kept.events.forEach(send)
          send({ t: 'text', d: kept.text })
          finish(kept.text, true)
          return
        }
        const spent = throttle(`live ${visitor}`, MAX_LIVE)
          ? 'That is a lot of model answers at once, so this is the plain lookup.'
          : takeLiveAnswer(dailyLimit())
            ? null
            : "Today's model answers are used up, so this is the plain lookup."
        if (spent) {
          send({ t: 'mode', mode: 'lookup' })
          lookup(spent)
          return
        }
        send({ t: 'mode', mode: 'live' })
        try {
          const run = runLive(question, { client: new OpenAI({ maxRetries: 0, timeout: TIMEOUT }), model, signal })
          const events: AskEvent[] = []
          let step = await run.next()
          while (!step.done) {
            if (step.value.t === 'tool') events.push(step.value)
            send(step.value)
            step = await run.next()
          }
          const sources = finish(step.value.text)
          if (sources.length) remember<Kept>(key, { events, text: step.value.text, sources })
        } catch {
          if (req.signal.aborted) return
          // the reason stays on the server; the visitor still gets an answer, and is told which kind
          lookup(undefined, signal.aborted ? 'the model took too long' : 'the model did not answer')
        }
      } finally {
        try {
          out.close()
        } catch {
          /* already closed by the visitor */
        }
      }
    },
  })
  return new Response(body, { headers: { ...HEADERS, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' } })
}
