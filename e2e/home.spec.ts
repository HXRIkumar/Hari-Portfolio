import { test, expect, type Page } from '@playwright/test'
import { aiSceneChunks, collectErrors, disableWebGL2 } from './helpers'

const MODEL = /\/models\/ai\/ai-scene-[\w-]+\.(glb|webp)(?:\?|$)/

function track(page: Page) {
  const requested: string[] = []
  page.on('request', (request) => requested.push(request.url()))
  return requested
}

test.describe('home: content', () => {
  test('hero states the role and the claim in a single h1', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/')
    const h1 = page.getByRole('heading', { level: 1 })
    await expect(h1).toHaveCount(1)
    await expect(h1).toHaveText(/^AI Engineer\s*—\s*I ship LLM features and customer integrations to production\.$/)
    await expect(page.getByRole('img', { name: /3D diorama of an AI system/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'See the work' })).toHaveAttribute('href', '#work')
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('six work cards, in order, each with a result and a Read more page', async ({ page }) => {
    await page.goto('/')
    const work = page.locator('#work')
    const cards = work.locator('article')
    const names = ['Switchboard', 'Kist', 'TalbotIQ Axiom', 'Rootline', 'Loop', 'CHECKMATE']
    await expect(cards).toHaveCount(names.length)
    for (const [i, name] of names.entries()) {
      await expect(cards.nth(i).getByRole('heading', { level: 3 })).toHaveText(new RegExp(`^${name}\\. `))
      await expect(cards.nth(i).getByRole('link', { name: new RegExp(`^Read more\\s+about ${name}$`) }))
        .toHaveAttribute('href', /^\/(case-studies|work)\//)
    }
    // Simulated results must say so on the page.
    await expect(cards.nth(1)).toContainText('simulated scenarios')
    // AgentProof is retired from every listing.
    await expect(page.locator('main')).not.toContainText(/AgentProof/i)
  })

  test('a case study page reads Problem → What I built → Result → What I learned → Stack', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/case-studies/apollo-tyres')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ATTP — CAD tread-pattern tuning workbench')
    const labels = await page.locator('.case__body').getByRole('heading', { level: 2 }).allTextContents()
    expect(labels).toEqual(['Problem', 'What I built', 'Result', 'What I learned', 'Stack'])
    await expect(page.getByText(/estimate, not a controlled study/)).toBeVisible()
    expect(errors.page).toEqual([])
  })

  test('experience lists every employer with its logo, most recent first', async ({ page }) => {
    await page.goto('/')
    const orgs = await page.locator('.xp__org').allTextContents()
    expect(orgs.map((o) => o.split(' · ')[0])).toEqual(['Xeno', 'TalbotIQ', 'Apollo Tyres', 'Tata Electronics'])
    await expect(page.locator('.xp__edu')).toContainText('SRM Institute of Science and Technology')
    const logos = page.locator('.xp__logo')
    await expect(logos).toHaveCount(4)
    for (const src of await logos.evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).getAttribute('src')))) {
      expect((await page.request.get(src!)).status()).toBe(200)
    }
  })

  test('open-source contributions link to the real PRs with their true state', async ({ page }) => {
    await page.goto('/')
    const oss = page.locator('#open-source')
    await expect(oss.getByRole('link', { name: /preserve JavaScript grader method receivers/ }))
      .toHaveAttribute('href', 'https://github.com/promptfoo/promptfoo/pull/12391')
    await expect(oss.getByRole('link', { name: /preserve generation options without a response model/ }))
      .toHaveAttribute('href', 'https://github.com/567-labs/instructor/pull/3011')
    await expect(oss.getByText('Open · in review')).toBeVisible()
    await expect(oss).not.toContainText(/\bmerged\b/i)
  })

  test('contact offers email, LinkedIn and GitHub', async ({ page }) => {
    await page.goto('/')
    const contact = page.locator('#contact')
    await expect(contact.getByRole('link', { name: 'Email me' })).toHaveAttribute('href', /^mailto:.+@gmail\.com$/)
    await expect(contact.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', /linkedin\.com/)
    await expect(contact.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', /github\.com\/HXRIkumar/)
  })

  test('section anchors are never marked as the current page', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(0)
  })
})

test.describe('home: 3D is an enhancement', () => {
  test('nothing 3D loads before intent; pointer intent upgrades to the live scene', async ({ page }) => {
    const errors = collectErrors(page)
    const requested = track(page)
    const chunks = aiSceneChunks()
    expect(chunks.length, 'manifest must list the lazy AI scene').toBeGreaterThan(0)
    await page.goto('/', { waitUntil: 'networkidle' })
    expect(requested.filter((url) => MODEL.test(url))).toEqual([])
    expect(requested.filter((url) => chunks.some((c) => url.includes(c)))).toEqual([])
    await page.mouse.move(700, 400)
    await page.mouse.move(760, 420)
    await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
    await expect(page.locator('.hero-stage canvas')).toHaveCount(1)
    // model + room bake + sled bake
    expect(requested.filter((url) => MODEL.test(url)).length).toBe(3)
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
  })

  async function expectPosterOnly(page: Page) {
    const requested = track(page)
    const chunks = aiSceneChunks()
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.mouse.move(300, 300)
    await page.waitForTimeout(1500)
    await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'poster')
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByRole('img', { name: /3D diorama of an AI system/ })).toBeVisible()
    expect(requested.filter((url) => MODEL.test(url))).toEqual([])
    expect(requested.filter((url) => chunks.some((c) => url.includes(c)))).toEqual([])
  }

  test('reduced motion keeps the poster and downloads no WebGL', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expectPosterOnly(page)
  })

  test('no WebGL2 keeps the poster', async ({ page }) => {
    await disableWebGL2(page)
    await expectPosterOnly(page)
  })

  test('Save-Data keeps the poster', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true }) })
    })
    await expectPosterOnly(page)
  })

  test.describe('phone', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    test('a phone gets the live story, framed for portrait, with no horizontal scroll', async ({ page }) => {
      const errors = collectErrors(page)
      await page.goto('/', { waitUntil: 'networkidle' })
      await page.evaluate(() => window.scrollBy(0, 2))
      await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
      await page.evaluate(() => {
        const story = document.querySelector<HTMLElement>('.story')!
        window.scrollTo(0, story.offsetTop + 0.2 * (story.offsetHeight - window.innerHeight))
      })
      await expect.poll(() => page.locator('[data-beat="card-0"]').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.8)
      // The caption sits at the bottom of the screen on phones, clear of the skip link.
      const box = await page.locator('[data-beat="card-0"]').boundingBox()
      expect(box!.y + box!.height).toBeGreaterThan(844 * 0.75)
      const skip = await page.locator('.story__skip').boundingBox()
      expect(box!.y).toBeGreaterThan(skip!.y + skip!.height)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await expect(page.locator('#work article')).toHaveCount(6)
      expect(errors.page).toEqual([])
    })

    test('a low-memory phone keeps the poster and all content', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => 2 })
      })
      await expectPosterOnly(page)
      await expect(page.locator('#work article')).toHaveCount(6)
    })
  })

  test('the story pins and reveals project sleds, skills and chapters as you scroll', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.mouse.move(700, 400)
    await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
    const scrollTo = (p: number) => page.evaluate((progress) => {
      const story = document.querySelector<HTMLElement>('.story')!
      const top = story.getBoundingClientRect().top + window.scrollY
      window.scrollTo(0, top + progress * (story.offsetHeight - window.innerHeight))
    }, p)
    const opacity = (selector: string) => page.locator(selector).evaluate((el) => Number(getComputedStyle(el).opacity))

    // The stage stays pinned while the story scrolls.
    await scrollTo(0.2)
    await expect.poll(() => page.locator('.story__sticky').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0)
    await expect.poll(() => opacity('[data-beat="card-0"]')).toBeGreaterThan(0.8)
    await expect(page.locator('[data-beat="card-0"]')).toContainText('1 / 03 · Switchboard')
    await expect(page.locator('[data-beat="card-0"] dt')).toHaveText(['Problem', 'Built', 'Result'])

    // Each project card follows the last, then the rack hands over to skills.
    await scrollTo(0.29)
    await expect.poll(() => opacity('[data-beat="card-1"]')).toBeGreaterThan(0.8)
    await expect(page.locator('[data-beat="card-1"]')).toContainText('2 / 03 · Kist')
    await scrollTo(0.38)
    await expect.poll(() => opacity('[data-beat="card-2"]')).toBeGreaterThan(0.8)
    await expect(page.locator('[data-beat="card-2"]')).toContainText('3 / 03 · TalbotIQ')
    await expect(page.locator('[data-beat^="card-"]')).toHaveCount(3)
    expect(await opacity('.story__hero')).toBeLessThan(0.05)

    await scrollTo(0.56)
    await expect.poll(() => opacity('[data-beat="skills"]')).toBeGreaterThan(0.8)
    await expect(page.locator('[data-beat="skills"] li')).not.toHaveCount(0)

    // Chapter rail jumps to a chapter.
    await page.getByRole('button', { name: 'Production' }).click()
    await expect.poll(() => opacity('[data-beat="prod"]'), { timeout: 15_000 }).toBeGreaterThan(0.8)
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
  })

  test('hovering a part of the system names it; clicking flies into its chapter', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.mouse.move(700, 400)
    await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
    await page.waitForTimeout(1500)
    const tip = page.locator('.scene-tip')
    await expect(tip).toHaveAttribute('data-show', 'false')
    // The GPU rack sits on the left of the hero frame at 1440x900.
    await page.mouse.move(760, 470, { steps: 4 })
    await expect(tip).toHaveAttribute('data-show', 'true')
    await expect(tip.locator('strong')).toHaveText('The rack')
    await page.mouse.click(760, 470)
    await expect.poll(() => page.locator('[data-beat="card-0"]').evaluate((el) => Number(getComputedStyle(el).opacity)),
      { timeout: 15_000 }).toBeGreaterThan(0.8)
  })

  test('a failed model download leaves the poster in place', async ({ page }) => {
    await page.route('**/models/ai/**', (route) => route.abort())
    await page.goto('/')
    await page.mouse.move(600, 400)
    await page.waitForTimeout(4000)
    await expect(page.getByRole('img', { name: /3D diorama of an AI system/ })).toBeVisible()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })
})
