import { expect, test, type Page } from '@playwright/test'
import { getProject } from '@/content/projects'
import { siteConfig } from '@/content/site'
import { CASE_STUDIES, NOT_FOUND, ROUTES, SITE, localPath } from './helpers'

const meta = (page: Page, key: string) =>
  page.locator(`meta[property="${key}"], meta[name="${key}"]`).first().getAttribute('content')

/** "https://hxri.dev/" and "https://hxri.dev" are the same page. */
const same = (url: string | null) => url?.replace(/\/$/, '')

type Node = Record<string, unknown>

async function jsonLd(page: Page): Promise<Node[]> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
  // Every block parses as JSON with a schema.org context.
  return blocks.flatMap((text) => {
    const data = JSON.parse(text) as Node
    expect(data['@context']).toBe('https://schema.org')
    return (data['@graph'] as Node[] | undefined) ?? [data]
  })
}

test.describe('page metadata', () => {
  for (const route of ROUTES) {
    test(`${route} has canonical, Open Graph and Twitter tags with a working image`, async ({ page, request }) => {
      await page.goto(route)
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')
      expect(same(canonical)).toBe(same(`${SITE}${route}`))
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1)

      const title = await page.title()
      const description = await meta(page, 'description')
      expect(await meta(page, 'og:title')).toBe(title)
      expect(await meta(page, 'og:description')).toBe(description)
      expect(same(await meta(page, 'og:url'))).toBe(same(canonical))
      expect(await meta(page, 'og:type')).toBe('website')
      expect(await meta(page, 'twitter:card')).toBe('summary_large_image')
      expect(await meta(page, 'twitter:title')).toBe(title)
      expect(await meta(page, 'twitter:description')).toBe(description)
      expect(await page.locator('meta[name="robots"][content*="noindex"]').count()).toBe(0)

      const image = (await meta(page, 'og:image'))!
      expect(image.startsWith(`${SITE}/`), image).toBe(true)
      expect(await meta(page, 'twitter:image')).toBe(image)
      expect(await meta(page, 'og:image:width')).toBe('1200')
      expect(await meta(page, 'og:image:height')).toBe('630')
      expect(await meta(page, 'og:image:alt')).toBeTruthy()
      const response = await request.get(localPath(image))
      expect(response.status(), image).toBe(200)
      expect(response.headers()['content-type']).toBe('image/png')
      const png = await response.body()
      expect(png.subarray(1, 4).toString()).toBe('PNG')
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], 'PNG is 1200x630').toEqual([1200, 630])
    })
  }

  test('the 404 is not indexed and has no canonical', async ({ page }) => {
    await page.goto(NOT_FOUND)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0)
  })

  test('the favicon link loads', async ({ page, request }) => {
    await page.goto('/')
    const icons = await page.locator('link[rel~="icon"]').evaluateAll((ls) => ls.map((l) => l.getAttribute('href')!))
    expect(icons.length).toBeGreaterThan(0)
    for (const href of icons) expect((await request.get(localPath(href))).status(), href).toBe(200)
  })
})

test.describe('JSON-LD', () => {
  test('home has exactly one Person, with his name, title and profiles', async ({ page }) => {
    await page.goto('/')
    const nodes = await jsonLd(page)
    const people = nodes.filter((n) => n['@type'] === 'Person')
    expect(people).toHaveLength(1)
    const [person] = people
    expect(person).toMatchObject({
      '@id': `${SITE}/#person`,
      name: siteConfig.name,
      jobTitle: siteConfig.jobTitle,
      url: SITE,
      sameAs: [siteConfig.github, siteConfig.linkedin],
    })
    // Nothing private in it.
    expect(person).not.toHaveProperty('telephone')
    expect(person).not.toHaveProperty('birthDate')
    const site = nodes.find((n) => n['@type'] === 'WebSite')!
    expect(site).toMatchObject({ url: SITE, author: { '@id': `${SITE}/#person` } })
  })

  for (const path of CASE_STUDIES) {
    test(`${path} has a project node pointing at its repo and at the Person`, async ({ page }) => {
      const project = getProject(path.split('/').pop()!)!
      await page.goto(path)
      const nodes = await jsonLd(page)
      const code = nodes.filter((n) => n['@type'] === 'SoftwareSourceCode')
      expect(code).toHaveLength(1)
      expect(code[0]).toMatchObject({
        name: project.name,
        url: `${SITE}${path}`,
        codeRepository: project.repoUrl,
        author: { '@id': `${SITE}/#person`, name: siteConfig.name },
      })
      expect(String(code[0].description).length).toBeGreaterThan(50)
      expect(project.repoUrl).toMatch(/^https:\/\/github\.com\/HXRIkumar\//)
      // The site-wide Person is still there exactly once.
      expect(nodes.filter((n) => n['@type'] === 'Person')).toHaveLength(1)
    })
  }
})
