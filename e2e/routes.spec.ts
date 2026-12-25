import { test, expect } from '@playwright/test'
import { collectErrors, EXPECTED_ORIGIN, EXPERIENCE_ROUTES, ROUTES, UNLISTED_ROUTES } from './helpers'

test.describe('routes', () => {
  for (const route of [...ROUTES, ...EXPERIENCE_ROUTES]) {
    test(`${route} responds 200 and renders clean`, async ({ page }) => {
      const errors = collectErrors(page)
      // The WebGL journey is exercised by cinematic.spec.ts; route checks verify
      // server content and hydration without spending a GPU context per route.
      await page.emulateMedia({ reducedMotion: 'reduce' })

      const response = await page.goto(route, { waitUntil: 'networkidle' })
      expect(response, `no response for ${route}`).not.toBeNull()
      expect(response!.status(), `status for ${route}`).toBe(200)

      // A route must have exactly one h1 — the a11y heading-order contract.
      await expect(page.locator('h1')).toHaveCount(1)

      expect(errors.page, `uncaught page errors on ${route}`).toEqual([])
      expect(errors.console, `console errors on ${route}`).toEqual([])
      expect(errors.failedRequests, `failed requests on ${route}`).toEqual([])
    })
  }

  test('unknown route renders the 404 page', async ({ page }) => {
    const response = await page.goto('/no-such-route')
    expect(response!.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1, name: '404' })).toBeVisible()
    // The 404 must stay navigable, not be a dead end.
    await expect(page.getByRole('link', { name: 'Back home' })).toBeVisible()
  })

  test('unknown project and case-study slugs return a real 404', async ({ request }) => {
    expect((await request.get('/work/no-such-project')).status()).toBe(404)
    expect((await request.get('/case-studies/no-such-study')).status()).toBe(404)
  })

  test('retired projects still answer old links but are listed nowhere', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text()
    const home = await (await request.get('/')).text()
    const work = await (await request.get('/work')).text()
    for (const route of UNLISTED_ROUTES) {
      expect((await request.get(route)).status(), `status for ${route}`).toBe(200)
      expect(sitemap, `sitemap lists ${route}`).not.toContain(`${route}</loc>`)
      expect(home, `/ links to ${route}`).not.toContain(`href="${route}"`)
      expect(work, `/work links to ${route}`).not.toContain(`href="${route}"`)
    }
  })

  test('crawlability endpoints serve', async ({ request }) => {
    const robots = await request.get('/robots.txt')
    expect(robots.status()).toBe(200)
    const robotsBody = await robots.text()
    // /dev/* must stay out of the index (dev-only calibration harnesses).
    expect(robotsBody).toContain('/dev/')
    expect(robotsBody).toContain('Sitemap:')
    // The base URL must be whatever siteConfig resolved at BUILD time, and nothing
    // else. Unset locally that is localhost:3000 by design, so asserting "never
    // localhost" would just fail every local run; asserting the resolver's own
    // contract is the check that actually catches a hardcoded or leaked origin.
    expect(robotsBody).toContain(`Sitemap: ${EXPECTED_ORIGIN}/sitemap.xml`)
    expect(robotsBody).toContain(`Host: ${EXPECTED_ORIGIN}`)
    if (process.env.NEXT_PUBLIC_SITE_URL) expect(robotsBody).not.toContain('localhost')

    const sitemap = await request.get('/sitemap.xml')
    expect(sitemap.status()).toBe(200)
    const sitemapBody = await sitemap.text()
    for (const route of ROUTES) {
      const suffix = route === '/' ? '' : route
      expect(sitemapBody, `sitemap missing ${route}`).toContain(
        `${EXPECTED_ORIGIN}${suffix}</loc>`,
      )
    }
  })

  test('static assets the pages depend on all resolve', async ({ request }) => {
    for (const asset of [
      '/models/macbook-opt.glb',
      '/models/studio/hari-office-v6.glb',
      '/models/studio/ground-shadow-v6.webp',
      '/posters/office-v6.webp',
      '/posters/office-small-v6.webp',
      '/wallpapers/graphite.jpg',
      '/icon.svg',
      '/opengraph-image',
    ]) {
      const res = await request.get(asset)
      expect(res.status(), `status for ${asset}`).toBe(200)
    }
    // Deleted in task 3 — it must not come back; 8.3 MB unreferenced.
    expect((await request.get('/models/macbook.glb')).status()).toBe(404)
  })

  test('JSON-LD in the document head is valid parseable JSON', async ({ page }) => {
    await page.goto('/')
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(blocks.length).toBeGreaterThanOrEqual(2)
    const types = blocks.map((raw) => {
      const parsed = JSON.parse(raw) as { '@context'?: string; '@type'?: string }
      expect(parsed['@context']).toBe('https://schema.org')
      return parsed['@type']
    })
    expect(types).toContain('Person')
    expect(types).toContain('WebSite')
  })
})
