import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('the home page opens with its headline and no errors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('I build AI agents')
  expect(await page.locator('meta[name="robots"][content*="noindex"]').count()).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  expect(errors).toEqual([])
})

test('every file the page asks for is there', async ({ page, request }) => {
  await page.goto('/')
  const urls = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[src],link[href],a[href^="/"]')]
      .map((e) => e.getAttribute('src') ?? e.getAttribute('href') ?? '')
      .filter((u) => u.startsWith('/')),
  )
  for (const url of new Set([...urls, '/og.png', '/robots.txt', '/sitemap.xml'])) expect((await request.get(url)).status(), url).toBe(200)
})

for (const [from, to] of [
  ['/proto/d', '/'],
  ['/work', '/#work'],
  ['/work/pulsepoll', '/#work'],
  ['/case-studies/xeno', '/#experience'],
  ['/about', '/#about'],
  ['/contact', '/#contact'],
  ['/resume', '/Hari-K-Resume.pdf'],
  ['/demo/contentops', '/'],
])
  test(`${from} leads to ${to}`, async ({ request }) => {
    const res = await request.get(from!, { maxRedirects: 0 })
    expect(res.status()).toBe(307)
    expect(res.headers().location).toBe(to)
  })

test('the page scrolls freely and a link goes to its section', async ({ page }) => {
  await page.goto('/')
  await page.locator('a[href="#contact"]').first().click()
  await expect(page.locator('.mail .addr')).toBeInViewport()
  await expect(page.locator('.mail')).toHaveClass(/drawn/)
})
