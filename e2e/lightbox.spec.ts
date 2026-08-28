import { test, expect } from '@playwright/test'

/**
 * The lightbox keyboard contract (ImageLightbox + ProjectGallery). This gallery
 * has 5 real screenshots, so wrap-around is observable in both directions.
 */
const CASE_STUDY = '/work/loop-ai-marketing-copilot'
const COUNT = 5

test.describe('image lightbox', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(CASE_STUDY)
  })

  test('opens on the clicked image and reports its position', async ({ page }) => {
    const triggers = page.getByRole('button', { name: /^Open image: / })
    await expect(triggers).toHaveCount(COUNT)

    await triggers.first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-modal', 'true')
    await expect(dialog).toHaveAttribute('aria-label', new RegExp(`image 1 of ${COUNT}$`))
  })

  test('arrow keys navigate and wrap in both directions', async ({ page }) => {
    await page.getByRole('button', { name: /^Open image: / }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toHaveAttribute('aria-label', new RegExp(`image 1 of ${COUNT}$`))

    await page.keyboard.press('ArrowRight')
    await expect(dialog).toHaveAttribute('aria-label', new RegExp(`image 2 of ${COUNT}$`))

    await page.keyboard.press('ArrowLeft')
    await expect(dialog).toHaveAttribute('aria-label', new RegExp(`image 1 of ${COUNT}$`))

    // wrap backwards off the first image onto the last
    await page.keyboard.press('ArrowLeft')
    await expect(dialog).toHaveAttribute('aria-label', new RegExp(`image ${COUNT} of ${COUNT}$`))

    // and forwards off the last back onto the first
    await page.keyboard.press('ArrowRight')
    await expect(dialog).toHaveAttribute('aria-label', new RegExp(`image 1 of ${COUNT}$`))
  })

  test('Escape closes and returns focus to the trigger', async ({ page }) => {
    const trigger = page.getByRole('button', { name: /^Open image: / }).nth(1)
    await trigger.click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // Focus must land back on the exact tile that opened it, not on <body>.
    await expect(trigger).toBeFocused()
  })

  // The dialog has TWO buttons labelled "Close image viewer": the full-bleed
  // backdrop (tabindex=-1, mouse-only) and the visible X. Index, not name, is the
  // only way to tell them apart. (The duplicate accessible name is a real, if
  // minor, a11y smell — a screen reader announces the same control twice.)
  test('the close button also closes and returns focus', async ({ page }) => {
    const trigger = page.getByRole('button', { name: /^Open image: / }).first()
    await trigger.click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Close image viewer' })
      .last()
      .click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('clicking the backdrop closes and returns focus', async ({ page }) => {
    const trigger = page.getByRole('button', { name: /^Open image: / }).first()
    await trigger.click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Close image viewer' })
      .first()
      .click({ position: { x: 5, y: 5 } })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })

  test('focus starts inside the dialog and Tab stays trapped', async ({ page }) => {
    await page.getByRole('button', { name: /^Open image: / }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeFocused()

    // Tab through more stops than the dialog contains; focus must never escape it.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab')
      const inside = await dialog.evaluate((root) => root.contains(document.activeElement))
      expect(inside, `focus escaped the dialog on Tab ${i + 1}`).toBe(true)
    }
  })

  test('page scroll is locked while the lightbox is open', async ({ page }) => {
    await page.getByRole('button', { name: /^Open image: / }).first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await expect(page.locator('body')).toHaveCSS('overflow', 'hidden')

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden')
  })
})
