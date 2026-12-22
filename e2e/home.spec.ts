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
    await expect(h1).toHaveText(/Hari K, AI Engineer:\s*I build LLM products that hold up in production\./)
    await expect(page.getByRole('img', { name: /3D diorama of an AI system/ })).toBeVisible()
    await expect(page.getByRole('link', { name: 'See the work' })).toHaveAttribute('href', '#work')
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('five work cards show measured results and open a full case study', async ({ page }) => {
    await page.goto('/')
    const work = page.locator('#work')
    const cards = work.locator('article')
    await expect(cards).toHaveCount(5)
    for (const name of ['A support agent that can change real orders', 'A marketing agent that waits for a yes',
      'Performance reviews that AI drafts and people decide', 'Integrations and data fixes for national retail brands',
      'Tyre tread patterns tuned in minutes, not a working day']) {
      await expect(work.getByRole('heading', { level: 3, name })).toBeVisible()
    }
    for (let i = 0; i < 5; i++) {
      await expect(cards.nth(i).getByRole('list', { name: 'Results' }).locator('li')).not.toHaveCount(0)
      await expect(cards.nth(i).getByRole('link', { name: /Read the case study/ })).toHaveAttribute('href', /^\/(case-studies|work)\//)
    }
    // Simulated or estimated results must say so on the page.
    await expect(work.getByText(/team estimate/)).toBeVisible()
    await expect(page.getByText(/simulated scenarios right/)).toBeVisible()
  })

  test('the résumé opens as a PDF without a phone number in its links', async ({ page }) => {
    await page.goto('/')
    const href = await page.locator('.hero__actions').getByRole('link', { name: 'Résumé' }).getAttribute('href')
    const response = await page.request.get(href!)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('application/pdf')
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
  })

  test('a case study page reads Problem → What I built → Result → What I learned → Stack', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/case-studies/apollo-tyres')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tyre tread patterns tuned in minutes, not a working day')
    const labels = await page.locator('.case__body').getByRole('heading', { level: 2 }).allTextContents()
    expect(labels).toEqual(['Problem', 'What I built', 'Result', 'What I learned', 'Stack'])
    await expect(page.getByText(/estimate, not a controlled study/)).toBeVisible()
    expect(errors.page).toEqual([])
  })

  test('experience lists every employer with its logo, most recent first', async ({ page }) => {
    await page.goto('/')
    const orgs = await page.locator('.xp__org').allTextContents()
    expect(orgs).toEqual(['Xeno', 'TalbotIQ', 'Apollo Tyres', 'Tata Electronics',
      'SRM Institute of Science and Technology'])
    const logos = page.locator('.xp__logo')
    await expect(logos).toHaveCount(5)
    for (const src of await logos.evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).getAttribute('src')))) {
      expect((await page.request.get(src!)).status()).toBe(200)
    }
  })

  test('open-source contributions link to the real PRs with their true state', async ({ page }) => {
    await page.goto('/')
    const oss = page.locator('#open-source')
    await expect(oss.getByRole('link', { name: /Promptfoo/ }))
      .toHaveAttribute('href', 'https://github.com/promptfoo/promptfoo/pull/12391')
    await expect(oss.getByRole('link', { name: /Instructor/ }))
      .toHaveAttribute('href', 'https://github.com/567-labs/instructor/pull/3011')
    await expect(oss.getByText('Open · in review')).toBeVisible()
    await expect(oss).not.toContainText(/\bmerged\b/i)
  })

  test('contact offers email, LinkedIn and GitHub', async ({ page }) => {
    await page.goto('/')
    const contact = page.locator('#contact')
    await expect(contact.getByRole('link', { name: /@gmail\.com/ })).toHaveAttribute('href', /^mailto:/)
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
  test('nothing 3D runs before intent; pointer intent upgrades to the live scene', async ({ page }) => {
    const errors = collectErrors(page)
    const requested = track(page)
    const chunks = aiSceneChunks()
    expect(chunks.length, 'manifest must list the lazy AI scene').toBeGreaterThan(0)
    await page.goto('/')
    // The model files may be cached in the background, but no 3D code runs until intent.
    await page.waitForTimeout(2500)
    await expect(page.locator('.hero-stage canvas')).toHaveCount(0)
    expect(requested.filter((url) => chunks.some((c) => url.includes(c)))).toEqual([])
    await page.mouse.move(700, 400)
    await page.mouse.move(760, 420)
    await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
    await expect(page.locator('.hero-stage canvas')).toHaveCount(1)
    // model + room bake + sled bake
    expect(new Set(requested.filter((url) => MODEL.test(url))).size).toBe(3)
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
        window.scrollTo(0, story.offsetTop + 0.168 * (story.offsetHeight - window.innerHeight))
      })
      await expect.poll(() => page.locator('[data-beat="rack"]').evaluate((el) => Number(getComputedStyle(el).opacity))).toBeGreaterThan(0.8)
      // The caption sits at the bottom of the screen on phones.
      const box = await page.locator('[data-beat="rack"]').boundingBox()
      expect(box!.y + box!.height).toBeGreaterThan(844 * 0.75)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
      await expect(page.locator('#work article')).toHaveCount(5)
      expect(errors.page).toEqual([])
    })

    test('a low-memory phone keeps the poster and all content', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => 2 })
      })
      await expectPosterOnly(page)
      await expect(page.locator('#work article')).toHaveCount(5)
    })
  })

  test.describe('phone stills', () => {
    test.use({ viewport: { width: 428, height: 746 }, hasTouch: true, isMobile: true })
    const showsStill = async (page: Page, index: number, progress: number) => {
      await page.evaluate((p) => {
        const story = document.querySelector<HTMLElement>('.story')!
        window.scrollTo({ top: story.offsetTop + p * (story.offsetHeight - window.innerHeight), behavior: 'instant' })
      }, progress)
      await expect.poll(() => page.locator('.story__chapters img').nth(index)
        .evaluate((el: HTMLImageElement) => (el.naturalWidth ? Number(el.style.opacity) : 0))).toBeGreaterThan(0.9)
      await expect(page.locator('.story__chapters')).toHaveCSS('opacity', '1')
    }

    test('LinkedIn’s in-app browser gets a still per chapter and downloads no 3D', async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 428, height: 746 }, hasTouch: true, isMobile: true,
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.31' })
      const page = await context.newPage()
      const requested = track(page)
      await page.goto('/', { waitUntil: 'networkidle' })
      await page.touchscreen.tap(200, 90)
      await showsStill(page, 0, 0.168)
      await showsStill(page, 2, 0.65)
      await showsStill(page, 4, 0.915)
      await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'poster')
      expect(requested.filter((url) => MODEL.test(url))).toEqual([])
      await context.close()
    })

    test('losing the GPU context brings the stills back instead of a blank stage', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' })
      await page.touchscreen.tap(200, 90)
      await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
      await page.locator('.hero-stage canvas').evaluate((canvas: HTMLCanvasElement) =>
        canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext())
      await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'poster')
      await expect(page.locator('.hero-stage__poster')).toHaveCSS('opacity', '1')
      await showsStill(page, 2, 0.65)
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
    await scrollTo(0.168)
    await expect.poll(() => page.locator('.story__sticky').evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(0)
    await expect.poll(() => opacity('[data-beat="rack"]')).toBeGreaterThan(0.8)
    // The first sled is out, so the first project is the marked one.
    await expect(page.locator('[data-sled][data-out]')).toHaveText('Support agent')
    expect(await opacity('.story__hero')).toBeLessThan(0.05)

    await scrollTo(0.485)
    await expect.poll(() => opacity('[data-beat="retrieval"]')).toBeGreaterThan(0.8)

    // Chapter rail jumps to a chapter.
    await page.getByRole('button', { name: 'Production' }).click()
    await expect.poll(() => opacity('[data-beat="prod"]'), { timeout: 15_000 }).toBeGreaterThan(0.8)
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
  })

  test('hovering a part of the system names it; clicking flies into its chapter', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await page.mouse.move(700, 130)
    await expect(page.locator('.hero-stage')).toHaveAttribute('data-state', 'live', { timeout: 30_000 })
    await page.waitForTimeout(1500)
    const tip = page.locator('.scene-tip')
    await expect(tip).toHaveAttribute('data-show', 'false')
    // The GPU rack sits on the left of the hero frame at 1440x900.
    await page.mouse.move(760, 470, { steps: 4 })
    await expect(tip).toHaveAttribute('data-show', 'true')
    await expect(tip.locator('strong')).toHaveText('The rack')
    await page.mouse.click(760, 470)
    await expect.poll(() => page.locator('[data-beat="rack"]').evaluate((el) => Number(getComputedStyle(el).opacity)),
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
