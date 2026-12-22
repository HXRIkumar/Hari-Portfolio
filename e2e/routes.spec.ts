import { expect, test } from '@playwright/test'
import nextConfig from '../next.config'
import { projects } from '@/content/projects'
import { NOT_FOUND, ROUTES, SITE } from './helpers'

test.describe('routes', () => {
  test('ROUTES matches the routes the content defines', () => {
    const fromContent = ['/', '/work', '/about', '/resume', ...projects.map((p) => `/work/${p.slug}`)]
    expect([...ROUTES].sort()).toEqual(fromContent.sort())
  })

  test('every page answers 200 with one h1 and its own title and description', async ({ page }) => {
    const titles = new Map<string, string>()
    const descriptions = new Map<string, string>()
    for (const route of ROUTES) {
      const response = await page.goto(route)
      expect(response?.status(), route).toBe(200)
      await expect(page.locator('h1'), route).toHaveCount(1)

      const title = await page.title()
      const description = await page.locator('meta[name="description"]').getAttribute('content')
      expect(title, route).not.toBe('')
      expect(description?.length ?? 0, `${route} description`).toBeGreaterThan(50)
      expect(titles.get(title), `${route} repeats the title of ${titles.get(title)}`).toBeUndefined()
      expect(descriptions.get(description!), `${route} repeats a description`).toBeUndefined()
      titles.set(title, route)
      descriptions.set(description!, route)
    }
  })

  for (const url of [NOT_FOUND, '/work/no-such-project', '/work/switchboard/extra', '/case-studies']) {
    test(`${url} is a real 404 with the styled page`, async ({ page }) => {
      const response = await page.goto(url)
      expect(response?.status(), url).toBe(404)
      await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
      await expect(page).toHaveTitle(/^Page not found, Hari K$/)
      // Styled: the site header, footer and the canvas colour from globals.css are there.
      await expect(page.getByRole('banner')).toBeVisible()
      await expect(page.getByRole('contentinfo')).toBeVisible()
      const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
      expect(bg).toBe('rgb(246, 243, 236)')
      await expect(page.getByRole('main').getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
      await expect(page.getByRole('main').getByRole('link', { name: 'All work' })).toHaveAttribute('href', '/work')
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    })
  }

  test('a trailing slash redirects to the page, not a 404', async ({ request }) => {
    const hop = await request.get('/about/', { maxRedirects: 0 })
    expect(hop.status()).toBe(308)
    expect(hop.headers().location).toBe('/about')
  })

  test('every old URL redirects permanently to a page that loads', async ({ request }) => {
    const redirects = (await nextConfig.redirects?.()) ?? []
    expect(redirects.length).toBeGreaterThan(0)
    for (const { source, destination, permanent } of redirects) {
      expect(permanent, source).toBe(true)
      // ':id' stands for any old case-study id.
      const sources = source.includes(':id') ? ['loop', 'retailiq', 'anything'].map((id) => source.replace(':id', id)) : [source]
      for (const from of sources) {
        const hop = await request.get(from, { maxRedirects: 0 })
        expect(hop.status(), from).toBe(308)
        expect(hop.headers().location, from).toBe(destination)

        const [path, hash] = destination.split('#')
        const landed = await request.get(path)
        expect(landed.status(), `${from} -> ${destination}`).toBe(200)
        if (hash) expect(await landed.text(), `${destination} has the anchor`).toContain(`id="${hash}"`)
      }
    }
  })

  test('/sitemap.xml lists exactly the live routes on the canonical origin', async ({ request }) => {
    const response = await request.get('/sitemap.xml')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('xml')
    const locs = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
    for (const loc of locs) expect(loc.startsWith(SITE), loc).toBe(true)
    const paths = locs.map((loc) => new URL(loc).pathname)
    expect(new Set(paths).size, 'no duplicates').toBe(paths.length)
    expect(paths.sort()).toEqual([...ROUTES].sort())
  })

  test('/robots.txt allows everything and points at the sitemap', async ({ request }) => {
    const response = await request.get('/robots.txt')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/plain')
    const body = await response.text()
    expect(body).toMatch(/User-Agent: \*/i)
    expect(body).toMatch(/^Allow: \/$/m)
    expect(body).not.toMatch(/^Disallow: \/\s*$/m)
    expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  })

  test('/llms.txt is plain text and names all six projects', async ({ request }) => {
    const response = await request.get('/llms.txt')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toMatch(/^text\/plain/)
    const body = await response.text()
    expect(body.startsWith('# Hari K, AI Engineer')).toBe(true)
    expect(projects).toHaveLength(6)
    for (const p of projects) {
      expect(body, p.name).toContain(`[${p.name}](${SITE}/work/${p.slug})`)
      expect(body, `${p.name} figure`).toContain(`Result: ${p.evidence.figure} ${p.evidence.claim}`)
      expect(body, `${p.name} source`).toContain(p.evidence.source.href)
    }
  })

  test('the résumé PDF and the share image are served', async ({ request }) => {
    const pdf = await request.get('/Hari-K-Resume.pdf')
    expect(pdf.status()).toBe(200)
    expect(pdf.headers()['content-type']).toBe('application/pdf')

    const og = await request.get('/opengraph-image')
    expect(og.status()).toBe(200)
    expect(og.headers()['content-type']).toBe('image/png')
  })
})
