import { expect, test, type Page } from '@playwright/test'
import { heroResults } from '@/content/hero'
import { getProject } from '@/content/projects'
import { PINNED_SOURCE, hydrated, settled } from './helpers'

const NAME = 'Hari K AI Engineer'

const h1 = (page: Page) => page.getByRole('heading', { level: 1 })
const letters = (page: Page) => page.locator('#hero-title [data-ch]')
const results = (page: Page) => page.getByRole('list', { name: 'Results' }).getByRole('listitem')

/** The weight each letter is drawn at, read from --w (unset means the line's rest weight). */
const weights = (page: Page) =>
  letters(page).evaluateAll((els) =>
    els.map((el) => {
      const line = el.closest<HTMLElement>('[data-rest]')!
      const w = (el as HTMLElement).style.getPropertyValue('--w')
      return { rest: Number(line.dataset.rest), w: w ? Number(w) : Number(line.dataset.rest) }
    }),
  )

test.describe('hero results', () => {
  test('the three figures are the project data, in order', async ({ page }) => {
    expect(heroResults.map((r) => r.href)).toEqual(['/work/switchboard', '/work/loopwise', '/work/knowing-when-to-look'])
    await page.goto('/')
    await expect(results(page)).toHaveCount(3)
    for (const [i, r] of heroResults.entries()) {
      const project = getProject(r.href.split('/').pop()!)!
      expect(r.figure).toBe(project.evidence.figure)
      expect(r.baseline).toBe(project.evidence.baseline)
      const item = results(page).nth(i)
      await expect(item.locator('p.figure')).toHaveText(project.evidence.figure)
      await expect(item).toContainText(`vs ${project.evidence.baseline}`)
      const source = item.getByRole('link', { name: `Source file: ${project.evidence.source.label}` })
      await expect(source).toHaveAttribute('href', project.evidence.source.href)
      expect(project.evidence.source.href).toMatch(PINNED_SOURCE)
    }
  })

  test('each result links to its case study, which shows the same figure', async ({ page }) => {
    for (const r of heroResults) {
      await page.goto('/')
      // Chromium reads the absolutely positioned hidden span as its own block: "Switchboard , case study".
      await results(page).getByRole('link', { name: new RegExp(`^${r.name} ?, case study$`) }).click()
      await expect(page).toHaveURL(r.href)
      await expect(h1(page)).toHaveText(r.name)
      await expect(page.getByRole('main')).toContainText(r.figure)
      await expect(page.locator(`main a[href="${r.source.href}"]`).first()).toBeAttached()
    }
  })
})

test.describe('hero title', () => {
  test('pointer effect: letters near a fine pointer gain weight, then settle back', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch phones keep the plain text')
    await page.goto('/')
    await expect(letters(page)).toHaveCount('HariKAIEngineer'.length)
    await expect(h1(page)).toHaveAccessibleName(NAME)

    const lineBox = async () => (await page.locator('#hero-title [data-rest="600"]').boundingBox())!
    const before = await lineBox()

    // Rest pointer over the "r" of "Hari".
    const target = (await letters(page).nth(2).boundingBox())!
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 4 })
    await expect
      .poll(async () => (await weights(page))[2].w, { message: 'letter under the pointer gets heavier' })
      .toBeGreaterThan(700)
    // Letters far from the pointer stay at rest.
    const now = await weights(page)
    expect(now.at(-1)!.w).toBe(now.at(-1)!.rest)
    // The extra width goes back as margin, so the line keeps its size and place.
    await expect.poll(async () => Math.abs((await lineBox()).width - before.width)).toBeLessThan(2)
    expect(Math.abs((await lineBox()).x - before.x)).toBeLessThan(1)

    // Leaving the hero lets every letter return to its rest weight.
    await page.mouse.move(5, page.viewportSize()!.height - 5)
    await page.getByRole('contentinfo').hover()
    await expect.poll(async () => (await weights(page)).every((l) => l.w === l.rest)).toBe(true)
    await expect(h1(page)).toHaveAccessibleName(NAME)
  })

  test('with reduced motion the letters are never split', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the phone case has its own test')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await hydrated(page)
    await settled(page)
    await page.mouse.move(300, 300)
    await settled(page)
    await expect(letters(page)).toHaveCount(0)
    await expect(h1(page)).toHaveText(NAME)
    await expect(h1(page)).toHaveAccessibleName(NAME)
  })

  test('on a touch phone the letters are never split', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phone only')
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(false)
    await page.goto('/')
    await hydrated(page)
    await settled(page)
    const box = (await h1(page).boundingBox())!
    await page.touchscreen.tap(box.x + 10, box.y + 10)
    await settled(page)
    await expect(letters(page)).toHaveCount(0)
    await expect(h1(page)).toHaveText(NAME)
    await expect(h1(page)).toHaveAccessibleName(NAME)
  })

  test('the accessible name is "Hari K AI Engineer" before and after the split', async ({ page, isMobile }) => {
    // Without JavaScript: the server HTML.
    const html = await (await page.request.get('/')).text()
    const served = html.match(/<h1[^>]*>(.*?)<\/h1>/s)![1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
    expect(served).toBe(NAME)

    await page.goto('/')
    await hydrated(page)
    if (!isMobile) await expect(letters(page)).not.toHaveCount(0)
    await expect(h1(page)).toHaveAccessibleName(NAME)
    // Screen readers get the name once: the split letters are hidden from them.
    const exposed = await page.locator('#hero-title').ariaSnapshot()
    expect(exposed).toBe(`- heading "${NAME}" [level=1]`)
    await expect(page.getByRole('region', { name: NAME })).toBeVisible()
  })
})
