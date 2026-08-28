import type { Page } from '@playwright/test'

/**
 * Console/page errors that are expected off-Vercel and are NOT site bugs:
 * the Web Analytics and Speed Insights beacons 404 because `/_vercel/*` only
 * exists on Vercel's edge. Matched by URL, not by blanket-ignoring 404s, so a
 * real missing asset still fails the suite.
 */
const EXPECTED_ERROR_URL = /\/_vercel\//

export interface CollectedErrors {
  console: string[]
  page: string[]
  failedRequests: string[]
}

/**
 * Attaches error collectors to a page. Call before `goto`. The returned object is
 * filled in as the page runs; assert on it after the waits.
 */
export function collectErrors(page: Page): CollectedErrors {
  const out: CollectedErrors = { console: [], page: [], failedRequests: [] }

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return
    if (EXPECTED_ERROR_URL.test(msg.location().url)) return
    out.console.push(`${msg.text()} @ ${msg.location().url}`)
  })

  page.on('pageerror', (err) => {
    out.page.push(err.message)
  })

  page.on('response', (res) => {
    if (res.status() < 400) return
    if (EXPECTED_ERROR_URL.test(res.url())) return
    out.failedRequests.push(`${res.status()} ${res.url()}`)
  })

  return out
}

/**
 * The absolute origin `siteConfig.url` resolved at build time (src/content/site.ts):
 * NEXT_PUBLIC_SITE_URL, else a Vercel domain, else localhost:3000. Metadata,
 * sitemap, robots, OG and JSON-LD all derive from it — so it is asserted, not
 * assumed, and a build that leaks the wrong origin fails the suite.
 */
export const EXPECTED_ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(
  /\/$/,
  '',
)

/** Every real, indexable route the site serves. Mirrors app/sitemap.ts. */
export const ROUTES = [
  '/',
  '/work',
  '/contact',
  '/work/loop-ai-marketing-copilot',
  '/work/talentgraph-ai',
  '/work/aura-agentic-preprocessor',
  '/work/retailiq',
] as const

/**
 * The home cinematic's scroll track, as measured at the pinned 1440x900 viewport:
 * a 370vh section starting at document top. `scrollable` is the distance over
 * which track progress (`tp`) runs 0 -> 1.
 */
export const TRACK = {
  height: 3330,
  viewport: 900,
  get scrollable() {
    return this.height - this.viewport
  },
  /** Absolute page scroll (px) for a given track progress. */
  scrollFor(tp: number) {
    return Math.round(tp * this.scrollable)
  },
}

/**
 * Jump the page to an absolute scroll offset. Goes through Lenis when present —
 * `window.scrollTo` alone fights the smooth-scroll loop, which then eases the
 * page back and makes assertions flaky.
 */
export async function scrollTo(page: Page, y: number) {
  await page.evaluate((target) => {
    const lenis = (
      window as unknown as {
        __lenis?: { scrollTo: (y: number, opts?: { immediate?: boolean }) => void }
      }
    ).__lenis
    if (lenis) lenis.scrollTo(target, { immediate: true })
    else window.scrollTo(0, target)
  }, y)
  // one rAF tick for the cinematic loop to read the new scroll, plus settle time
  await page.waitForTimeout(600)
}

/** Makes `canvas.getContext('webgl2')` return null, so useCanRender3D sees no WebGL2. */
export async function disableWebGL2(page: Page) {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function patched(
      this: HTMLCanvasElement,
      id: string,
      ...rest: unknown[]
    ) {
      if (id === 'webgl2' || id === 'webgl' || id === 'experimental-webgl') return null
      return (original as unknown as (...a: unknown[]) => unknown).call(this, id, ...rest)
    } as typeof HTMLCanvasElement.prototype.getContext
  })
}
