import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { projects } from '@/content/projects'
import { siteConfig } from '@/content/site'
import { PAGES, PHONE, PINNED_SOURCE, ROUTES, localPath } from './helpers'
import { readPdf } from './pdf'

const SECTIONS = [
  ['problem', 'The problem'],
  ['built', 'What I built'],
  ['measured', 'How I measured it'],
  ['result', 'Result'],
  ['comes-next', 'What comes next'],
] as const

/** Banned anywhere in what the server sends: copy, metadata, JSON-LD. */
const BANNED: [string, RegExp][] = [
  ['an em dash', /\u2014/],
  ['"CGPA"', /CGPA/i],
  ['"TODO"', /\bTODO\b/],
  ['lorem ipsum', /\blorem\b/i],
  ['"learning to"', /\blearning to\b/i],
  ['a co-author trailer', /Co-Authored-By|Generated with/i],
]

/** Copy that undersells (hard rule). "reinforcement learning" is a method, not a state. */
const UNDERSELLING = /\b(student|aspiring|toy|trying|not yet|just|small|simple)\b|(?<!reinforcement )\blearning\b/i

test.describe('case studies', () => {
  for (const project of projects) {
    test(`${project.slug} has the five sections and a sourced result table`, async ({ page }) => {
      await page.goto(`/work/${project.slug}`)
      const main = page.getByRole('main')
      await expect(main.getByRole('heading', { level: 1 })).toHaveText(project.name)

      const h2s = main.locator('h2[id]')
      await expect(h2s).toHaveCount(SECTIONS.length)
      for (const [i, [id, title]] of SECTIONS.entries()) {
        await expect(h2s.nth(i)).toHaveAttribute('id', id)
        await expect(h2s.nth(i)).toHaveText(title)
        // Each section has body copy under its heading.
        const words = await page.locator(`section[aria-labelledby="${id}"], h2#${id} ~ *`).first().innerText()
        expect(words.trim().length, `${id} has content`).toBeGreaterThan(20)
      }

      const table = main.getByRole('region', { name: `${project.name} results` }).getByRole('table')
      await expect(table).toBeVisible()
      await expect(table.locator('thead th')).toHaveText(['Measure', 'Result', 'Baseline', 'Source file'])
      const rows = table.locator('tbody tr')
      await expect(rows).toHaveCount(project.results.length)
      expect(project.results.length).toBeGreaterThan(0)
      for (const [i, row] of project.results.entries()) {
        const tr = rows.nth(i)
        // The table sets pass¹ to pass⁴ as <sup> digits.
        const measure = row.measure.replace(/[¹²³⁴]/g, (c) => String('¹²³⁴'.indexOf(c) + 1))
        await expect(tr.locator('th[scope="row"]')).toHaveText(measure)
        await expect(tr.locator('td').first()).toHaveText(row.result)
        const link = tr.locator('td').nth(2).getByRole('link')
        await expect(link, `${project.slug} row ${i + 1} has a source link`).toHaveCount(1)
        const href = (await link.getAttribute('href'))!
        expect(href, `${project.slug} row ${i + 1}`).toMatch(PINNED_SOURCE)
        expect(href).toBe(row.source.href)
      }

      // The headline figure appears on the page and its source is linked.
      await expect(main).toContainText(project.evidence.figure)
      expect(project.evidence.source.href).toMatch(PINNED_SOURCE)
    })
  }

  test('every GitHub file link on the site is pinned to a 40-character commit', async ({ page }) => {
    for (const route of PAGES) {
      await page.goto(route)
      const blobs = await page
        .locator('a[href*="github.com/"][href*="/blob/"], a[href*="github.com/"][href*="/tree/"]')
        .evaluateAll((as) => as.map((a) => a.getAttribute('href')!))
      for (const href of blobs) {
        expect(href, route).toMatch(/\/(blob|tree)\/[0-9a-f]{40}\//)
      }
    }
  })
})

test.describe('copy', () => {
  test('no page, nor llms.txt, carries banned text', async ({ request }) => {
    for (const path of [...PAGES, '/llms.txt', '/sitemap.xml', '/robots.txt']) {
      const body = await (await request.get(path)).text()
      for (const [what, pattern] of BANNED) {
        expect(body.match(pattern)?.[0], `${path} contains ${what}`).toBeUndefined()
      }
    }
  })

  test('no phone number and no underselling words in what a visitor reads', async ({ page, request }) => {
    const texts: [string, string][] = []
    for (const route of PAGES) {
      await page.goto(route)
      const text = await page.evaluate(() =>
        [
          document.title,
          ...[...document.querySelectorAll('meta[content]')].map((m) => m.getAttribute('content')),
          ...[...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
          document.body.innerText,
          // Text that is in the page but not painted: hidden labels.
          ...[...document.querySelectorAll('.visually-hidden, [aria-label]')].map((el) => el.textContent + ' ' + (el.getAttribute('aria-label') ?? '')),
        ].join('\n'),
      )
      texts.push([route, text])
      expect(await page.locator('a[href^="tel:"]').count(), `${route} tel: link`).toBe(0)
    }
    texts.push(['/llms.txt', await (await request.get('/llms.txt')).text()])

    for (const [where, text] of texts) {
      for (const phone of PHONE) expect(text.match(phone)?.[0], `${where} has a phone number`).toBeUndefined()
      expect(text.match(UNDERSELLING)?.[0], `${where} undersells`).toBeUndefined()
    }
  })

  test('the email on the site is the one in the site config, everywhere', async ({ request }) => {
    for (const route of ROUTES) {
      const html = await (await request.get(route)).text()
      const emails = new Set(html.match(/[\w.+-]+@[\w-]+\.[\w.]+/g)?.filter((e) => !e.endsWith('.png') && !e.endsWith('.js')))
      for (const email of emails) expect(email, route).toBe(siteConfig.email)
    }
  })
})

test.describe('résumé PDF', () => {
  const file = readFileSync(new URL('../public/Hari-K-Resume.pdf', import.meta.url))
  const pdf = readPdf(file)

  test('is served, linked from the résumé page, and matches the file in public/', async ({ page, request }) => {
    const response = await request.get(siteConfig.resumePdf)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('application/pdf')
    expect(Buffer.compare(await response.body(), file)).toBe(0)

    await page.goto('/resume')
    await expect(page.locator(`main a[href="${siteConfig.resumePdf}"]`).first()).toBeVisible()
  })

  test('is one page with his name and contact links, and no phone number', () => {
    expect(file.subarray(0, 5).toString()).toBe('%PDF-')
    expect(pdf.pages).toBe(1)
    expect(pdf.text).toContain('Hari K')
    expect(pdf.text).toContain('AI Engineer')
    expect(pdf.text).toContain(siteConfig.email)
    for (const phone of PHONE) expect(pdf.text.match(phone)?.[0], 'phone number in the PDF').toBeUndefined()
    expect(pdf.text).not.toMatch(/CGPA|\u2014/i)
    for (const p of projects) expect(pdf.text, p.name).toContain(p.name)
  })

  test('its links point at live pages', async ({ request }) => {
    const uris = [...file.toString('latin1').matchAll(/\/URI \(([^)]+)\)/g)].map((m) => m[1])
    expect(uris).toContain(`mailto:${siteConfig.email}`)
    const local = uris.map(localPath).filter((u) => u.startsWith('/'))
    expect(local.length).toBeGreaterThanOrEqual(projects.length)
    for (const path of local) expect((await request.get(path)).status(), path).toBe(200)
    for (const uri of uris.filter((u) => u.startsWith('http') && !u.startsWith(siteConfig.url))) {
      expect(new URL(uri).host, uri).toMatch(/^(github\.com|www\.linkedin\.com)$/)
    }
  })
})
