import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { collectErrors, disableWebGL2 } from './helpers'

test.describe('studio: process board discovery', () => {
  test('the study is keyboard-accessible, links to real work and restores guide focus', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors = collectErrors(page)
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const trigger = page.getByRole('button', { name: 'Explore the desk', exact: true })
    await trigger.focus()
    await trigger.press('Enter')
    const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
    await expect(guide.getByText('A few things in the studio', { exact: true })).toBeVisible()
    const stops = guide.getByRole('navigation', { name: 'Desk discoveries', exact: true })
    await expect(stops.getByRole('button')).toHaveCount(4)
    const study = stops.getByRole('button', { name: 'Process board', exact: true })
    await study.focus()
    await study.press('Enter')
    await expect(study).toHaveAttribute('aria-pressed', 'true')
    await expect(stops.locator('[aria-pressed="true"]')).toHaveCount(1)
    await expect(page.locator('.studio')).toHaveAttribute('data-discovery', 'study')
    await expect(guide.getByRole('heading', { name: 'Make it useful.', exact: true })).toBeVisible()
    const work = guide.getByRole('link', { name: 'Read the case studies', exact: true })
    await expect(work).toHaveAttribute('href', '/work')
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(scan.violations.map(violation => ({ id: violation.id, targets: violation.nodes.map(node => node.target) }))).toEqual([])
    await study.press('Escape')
    await expect(guide).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('canvas')).toHaveCount(0)
    await trigger.press('Enter')
    await guide.getByRole('button', { name: 'Process board', exact: true }).click()
    await work.click()
    await expect(page).toHaveURL(/\/work$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(errors.page).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('four discoveries fit a small touch screen and the study opens real Field notes without WebGL', async ({ browser, baseURL }) => {
    const context = await browser.newContext({
      baseURL, viewport: { width: 320, height: 568 }, hasTouch: true, reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    try {
      await disableWebGL2(page)
      const errors = collectErrors(page)
      const requested: string[] = []
      page.on('request', request => requested.push(request.url()))
      await page.goto('/workspace', { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Explore the desk', exact: true }).tap()
      const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
      const stops = guide.getByRole('navigation', { name: 'Desk discoveries', exact: true })
      await expect(stops.getByRole('button')).toHaveCount(4)
      for (const button of await stops.getByRole('button').all()) {
        const bounds = await button.boundingBox()
        expect(bounds).not.toBeNull()
        if (!bounds) throw new Error('A studio discovery has no touch target')
        expect(bounds.x).toBeGreaterThanOrEqual(0)
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(320)
        expect(bounds.width).toBeGreaterThanOrEqual(44)
        expect(bounds.height).toBeGreaterThanOrEqual(44)
      }
      await stops.getByRole('button', { name: 'Process board', exact: true }).tap()
      await expect(guide.getByRole('heading', { name: 'Make it useful.', exact: true })).toBeVisible()
      expect(await guide.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      await guide.getByRole('button', { name: 'Read field notes', exact: true }).tap()
      const notes = page.getByRole('dialog', { name: 'Field notes', exact: true })
      await expect(notes).toBeVisible()
      await expect(notes.getByRole('navigation', { name: 'Engineering notes', exact: true }).getByRole('button')).toHaveCount(6)
      await expect(page.locator('canvas')).toHaveCount(0)
      expect(requested.filter(url => /\.(glb|gltf|bin)(?:\?|$)|\/models\/studio\//i.test(url))).toEqual([])
      expect(errors.page).toEqual([])
      expect(errors.failedRequests).toEqual([])
    } finally {
      await context.close()
    }
  })
})
