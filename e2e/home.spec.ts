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

test('opens light, even on a device set to dark, and remembers a switch to dark', async ({ browser }) => {
  const page = await (await browser.newContext({ colorScheme: 'dark' })).newPage()
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.locator('.theme').click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('on a phone the agent stays whole on the screen from top to bottom', async ({ browser }) => {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage()
  await page.goto('/')
  await page.waitForFunction(() => 'hxAgent' in window)
  const cut = await page.evaluate(() => {
    const { hxAgent } = window as unknown as { hxAgent: { at(y: number): { box: number[] } } }
    let worst = 0
    for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight; y += 8) {
      const [l, t, r, b] = hxAgent.at(y).box as [number, number, number, number]
      worst = Math.max(worst, -l, -t, r - innerWidth, b - innerHeight)
    }
    return worst
  })
  expect(cut).toBeLessThanOrEqual(1)
})

test('the star he carries can be pulled and always comes back', async ({ page }) => {
  await page.goto('/')
  const pendant = () => page.evaluate(() => (window as unknown as { hxAgent: { state: { pendant: { give: number; still: boolean } } } }).hxAgent.state?.pendant)
  await expect.poll(async () => (await pendant())?.still).toBe(true)
  const box = (await page.locator('.star-hit').boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 90, y + 120, { steps: 8 })
  await expect.poll(async () => (await pendant()).give).toBeGreaterThan(1)
  // never let go: it returns by itself
  await expect.poll(async () => (await pendant()).give, { timeout: 4000 }).toBeLessThan(0.3)
})
