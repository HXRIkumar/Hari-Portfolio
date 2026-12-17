import { expect, test } from '@playwright/test'
import { disableWebGL2 } from './helpers'

test.describe('studio: Enter entry contract', () => {
  test('a failed intent-time graphics probe does not move Explore out from under the pointer', async ({ page }) => {
    await disableWebGL2(page)
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const trigger = page.getByRole('button', { name: 'Explore the desk', exact: true })
    const before = await trigger.boundingBox()
    expect(before).not.toBeNull()
    await trigger.hover()
    await expect(page.getByText('Desktop ready · no 3D needed', { exact: true })).toBeVisible()
    const after = await trigger.boundingBox()
    expect(after).not.toBeNull()
    expect(Math.abs(after!.y - before!.y)).toBeLessThan(1)
    await trigger.click()
    await expect(page.getByRole('complementary', { name: 'Desk guide', exact: true })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
  })

  for (const surface of ['body', 'main', 'room'] as const) {
    test(`Enter opens the workspace from ${surface} focus`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto('/workspace', { waitUntil: 'networkidle' })
      if (surface === 'main') {
        await page.getByRole('link', { name: 'Skip to content', exact: true }).focus()
        await page.keyboard.press('Enter')
        await expect(page.locator('#main')).toBeFocused()
      } else if (surface === 'room') {
        await page.getByRole('group', { name: 'Office preview', exact: true }).focus()
      }
      await page.keyboard.press('Enter')
      await expect(page.getByRole('navigation', { name: 'Application dock', exact: true })).toBeVisible({ timeout: 4000 })
      await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'desktop')
      await expect(page.locator('canvas')).toHaveCount(0)
    })
  }

  test('Enter on a discovery control keeps its normal action', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const explore = page.getByRole('button', { name: 'Explore the desk', exact: true })
    await explore.focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('complementary', { name: 'Desk guide', exact: true })).toBeVisible()
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
  })
})
