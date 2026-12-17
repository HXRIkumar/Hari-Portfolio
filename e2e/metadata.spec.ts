import { test, expect, type APIRequestContext } from '@playwright/test'
import { EXPECTED_ORIGIN, EXPERIENCE_ROUTES, ROUTES } from './helpers'

/**
 * Per-route metadata. This is the part of the site a recruiter sees before they ever
 * load it — the tab title, the search snippet, the card that renders when someone
 * pastes the link into Slack — so it gets asserted rather than assumed.
 *
 * Read from the SERVER response, not the hydrated DOM: this is what a crawler and a
 * link unfurler get, and neither runs JavaScript.
 */

async function head(request: APIRequestContext, route: string) {
  const res = await request.get(route)
  expect(res.status(), `status for ${route}`).toBe(200)
  const html = await res.text()
  const meta = (pattern: RegExp) => pattern.exec(html)?.[1] ?? null
  return {
    title: meta(/<title>([^<]*)<\/title>/),
    description: meta(/<meta name="description" content="([^"]*)"/),
    canonical: meta(/<link rel="canonical" href="([^"]*)"/),
    robots: meta(/<meta name="robots" content="([^"]*)"/),
    ogTitle: meta(/<meta property="og:title" content="([^"]*)"/),
    ogUrl: meta(/<meta property="og:url" content="([^"]*)"/),
    ogImage: meta(/<meta property="og:image" content="([^"]*)"/),
    ogImageAlt: meta(/<meta property="og:image:alt" content="([^"]*)"/),
    twitterCard: meta(/<meta name="twitter:card" content="([^"]*)"/),
  }
}

test.describe('metadata', () => {
  for (const route of ROUTES) {
    test(`${route} has complete, correct metadata`, async ({ request }) => {
      const m = await head(request, route)

      expect(m.title, 'no <title>').toBeTruthy()
      expect(m.title!.length, `title too long for a SERP: "${m.title}"`).toBeLessThanOrEqual(65)
      expect(m.description, 'no meta description').toBeTruthy()
      expect(m.description!.length).toBeGreaterThan(50)

      // Canonical and og:url must be the absolute build-time origin, and must point at
      // THIS route — a canonical that silently points home de-indexes the page.
      const expected = `${EXPECTED_ORIGIN}${route === '/' ? '' : route}`
      expect(m.canonical, `canonical for ${route}`).toBe(expected)
      expect(m.ogUrl, `og:url for ${route}`).toBe(expected)

      expect(m.robots, 'a real route must be indexable').toContain('index')
      expect(m.robots).not.toContain('noindex')

      // Every route needs a card image. Next only injects the opengraph-image file
      // convention for routes that declare no `openGraph` object of their own, and
      // every route here declares one — so this has to be set explicitly.
      expect(m.ogImage, `no og:image for ${route}`).toBeTruthy()
      expect(m.ogImage, 'og:image must be absolute').toEqual(
        expect.stringMatching(/^https?:\/\//),
      )
      expect(m.ogImageAlt, `no og:image:alt for ${route}`).toBeTruthy()
      expect(m.twitterCard).toBe('summary_large_image')
    })
  }

  test('every route title is unique', async ({ request }) => {
    const titles = await Promise.all(ROUTES.map(async (r) => (await head(request, r)).title))
    expect(new Set(titles).size, `duplicate titles: ${JSON.stringify(titles)}`).toBe(
      ROUTES.length,
    )
  })

  test('every route description is unique', async ({ request }) => {
    const descriptions = await Promise.all(
      ROUTES.map(async (r) => (await head(request, r)).description),
    )
    expect(new Set(descriptions).size).toBe(ROUTES.length)
  })

  test('a case study shares its own screenshot, not the generic site card', async ({
    request,
  }) => {
    const m = await head(request, '/work/talentgraph-ai')
    expect(m.ogImage).toContain('/images/projects/talentgraph-ai/')
    expect(m.ogImageAlt).toContain('TalentGraph AI')
  })

  test('the og:image each route points at actually serves', async ({ request }) => {
    const seen = new Set<string>()
    for (const route of ROUTES) {
      const { ogImage } = await head(request, route)
      if (!ogImage || seen.has(ogImage)) continue
      seen.add(ogImage)
      // Strip the build-time origin: the suite talks to localhost:3100, while the
      // metadata carries whatever origin the build resolved.
      const path = ogImage.replace(EXPECTED_ORIGIN, '')
      const res = await request.get(path)
      expect(res.status(), `og:image ${path} does not serve`).toBe(200)
    }
    expect(seen.size, 'no og:image found on any route').toBeGreaterThan(0)
  })

  test('dev harnesses and duplicate experience entries are excluded from the index', async ({ request }) => {
    for (const route of ['/dev/cinematic', '/dev/inspect', '/dev/poster', ...EXPERIENCE_ROUTES]) {
      const res = await request.get(route)
      expect(res.status()).toBe(200)
      expect(/<meta name="robots" content="([^"]*)"/.exec(await res.text())?.[1]).toContain(
        'noindex',
      )
    }
  })

  test('direct experience entries have their own correct metadata', async ({ request }) => {
    for (const route of EXPERIENCE_ROUTES) {
      const m = await head(request, route)
      expect(m.title).toContain('Hari')
      expect(m.description?.length).toBeGreaterThan(50)
      expect(m.canonical).toBe(`${EXPECTED_ORIGIN}${route}`)
      expect(m.ogUrl).toBe(`${EXPECTED_ORIGIN}${route}`)
      expect(m.robots).toContain('noindex')
      expect(m.robots).toContain('follow')
    }
  })
})
