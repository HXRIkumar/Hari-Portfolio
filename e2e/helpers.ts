import { readFileSync } from 'node:fs'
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
  '/demo/contentops',
  '/work/pulsepoll',
  '/work/leadscout',
  '/work/contentops-n8n',
  '/work/loop-ai-marketing-copilot',
  '/work/talentgraph-ai',
  '/work/aura-agentic-preprocessor',
  '/work/retailiq',
  '/work/second-pass',
  '/case-studies/switchboard',
  '/case-studies/kist',
  '/case-studies/rootline',
  '/case-studies/xeno',
  '/case-studies/talbotiq',
  '/case-studies/apollo-tyres',
  '/case-studies/checkmate',
] as const

/** Retired projects: the page still answers old links, but no listing or sitemap shows it. */
export const UNLISTED_ROUTES = ['/work/agentproof'] as const

/** Duplicate experience entries remain directly usable but intentionally noindex. */
export const EXPERIENCE_ROUTES = ['/workspace', '/os'] as const

/** Resolve actual lazy scene URLs; production hashes do not contain "three". */
export function officeSceneChunks(): string[] {
  const manifest = JSON.parse(readFileSync('.next/react-loadable-manifest.json', 'utf8')) as Record<string, { files: string[] }>
  return [...new Set(Object.entries(manifest)
    .filter(([name]) => name.includes('StudioExperience') && name.includes('OfficeScene'))
    .flatMap(([, entry]) => entry.files)
    .filter(file => file.endsWith('.js')))]
}

/** Production chunks of the lazily imported home-hero WebGL scene (three, R3F, AIScene). */
export function aiSceneChunks(): string[] {
  const manifest = JSON.parse(readFileSync('.next/react-loadable-manifest.json', 'utf8')) as Record<string, { files: string[] }>
  return [...new Set(Object.entries(manifest)
    .filter(([name]) => name.includes('ScrollStory') && name.includes('AIScene'))
    .flatMap(([, entry]) => entry.files)
    .filter(file => file.endsWith('.js')))]
}

/** Lazy app chunks must not inflate an unopened desktop. A stale Arcade entry
 * is also a shipped-bundle regression even if no launcher points to it. */
export function studioAppChunks(component: string): string[] {
  const manifest = JSON.parse(readFileSync('.next/react-loadable-manifest.json', 'utf8')) as Record<string, { files: string[] }>
  return [...new Set(Object.entries(manifest)
    .filter(([name]) => name.includes(component))
    .flatMap(([, entry]) => entry.files)
    .filter(file => file.endsWith('.js')))]
}

/** Next lists shared utility dependencies alongside a lazy component. Select
 * the actual desktop implementation, not those already-needed common chunks.
 * The stable accessible landmark identifies the shipped UI independently of
 * hashes, module IDs, minification and development/production chunk layouts. */
export function desktopCodeChunks(): string[] {
  return studioAppChunks('MacDesktop').filter(file =>
    readFileSync(`.next/${file}`, 'utf8').includes('Application dock'),
  )
}

/** Isolate the capability check without creating a GPU context. Successful
 * tests must hold scene chunks so this small stub never reaches the renderer. */
export async function instrumentWebGLProbe(page: Page, supported = false) {
  await page.addInitScript((canCreateContext) => {
    const metrics = { probes: 0, releases: 0 }
    Object.defineProperty(window, '__studioWebGLProbe', { value: metrics })
    for (const property of ['hardwareConcurrency', 'deviceMemory']) {
      Object.defineProperty(navigator, property, { configurable: true, get: () => 8 })
    }
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function patched(
      this: HTMLCanvasElement,
      id: string,
      ...rest: unknown[]
    ) {
      if (id === 'webgl2' || id === 'webgl' || id === 'experimental-webgl') {
        metrics.probes += 1
        return canCreateContext ? {
          getExtension: (name: string) => name === 'WEBGL_lose_context'
            ? { loseContext: () => { metrics.releases += 1 } }
            : null,
        } : null
      }
      return (original as unknown as (...a: unknown[]) => unknown).call(this, id, ...rest)
    } as typeof HTMLCanvasElement.prototype.getContext
  }, supported)
}

export async function webGLProbeMetrics(page: Page) {
  return page.evaluate(() => (window as unknown as Window & {
    __studioWebGLProbe: { probes: number; releases: number }
  }).__studioWebGLProbe)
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
