import { createHash, randomBytes } from 'node:crypto'

/**
 * Guards that live in memory, so they hold for one server instance and start again with it.
 * The hard limit on spending is the monthly budget set on the OpenAI project itself.
 */
const SALT = randomBytes(16)
const WINDOW = 5 * 60_000
const seen = new Map<string, number[]>()

/** Seconds to wait, or 0 when the visitor may go on. Addresses are hashed with a key that is never stored. */
export function throttle(address: string, max: number, now = Date.now()): number {
  const k = createHash('sha256').update(SALT).update(address).digest('base64url').slice(0, 16)
  const recent = (seen.get(k) ?? []).filter((t) => now - t < WINDOW)
  if (seen.size > 5000) seen.clear()
  if (recent.length >= max) {
    seen.set(k, recent)
    return Math.ceil((WINDOW - (now - recent[0]!)) / 1000)
  }
  recent.push(now)
  seen.set(k, recent)
  return 0
}

let day = ''
let spent = 0
/** Takes one of today's model answers, or says there are none left. */
export function takeLiveAnswer(limit: number, today = new Date().toISOString().slice(0, 10)): boolean {
  if (today !== day) {
    day = today
    spent = 0
  }
  if (spent >= limit) return false
  spent++
  return true
}

const CACHE_FOR = 10 * 60_000
const cache = new Map<string, { at: number; value: unknown }>()
export function remember<T>(key: string, value: T, now = Date.now()): void {
  if (cache.size >= 200) cache.delete(cache.keys().next().value!)
  cache.set(key, { at: now, value })
}
export function recall<T>(key: string, now = Date.now()): T | null {
  const hit = cache.get(key)
  if (!hit) return null
  if (now - hit.at > CACHE_FOR) {
    cache.delete(key)
    return null
  }
  return hit.value as T
}
