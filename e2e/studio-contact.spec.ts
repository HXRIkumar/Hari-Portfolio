import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { collectErrors, instrumentWebGLProbe, webGLProbeMetrics } from './helpers'

test.describe('studio: connected conversation', () => {
  test('contact stays in the room, protects typing and returns keyboard focus', async ({ page }, testInfo) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await instrumentWebGLProbe(page)
    const errors = collectErrors(page)
    const models: string[] = []
    page.on('request', request => { if (/\.(glb|gltf|bin)(?:\?|$)/.test(request.url())) models.push(request.url()) })
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const trigger = page.getByRole('link', { name: /Have something in mind/ })
    await expect(trigger).toHaveAttribute('href', '/contact')
    await trigger.focus()
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Start a conversation', exact: true })
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(/\/workspace$/)
    const message = dialog.getByRole('textbox', { name: 'Your message', exact: true })
    await message.fill('Hello Hari,')
    await message.press('End')
    await message.press('Enter')
    await message.pressSequentially('I would like to discuss a role.')
    await expect(message).toHaveValue('Hello Hari,\nI would like to discuss a role.')
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    for (let count = 0; count < 12; count++) {
      await page.keyboard.press('Tab')
      expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true)
    }
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(scan.violations.map(issue => ({ id: issue.id, targets: issue.nodes.map(node => node.target) }))).toEqual([])
    await page.screenshot({ path: testInfo.outputPath('studio-conversation.png'), fullPage: true })
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    expect(await webGLProbeMetrics(page)).toEqual({ probes: 0, releases: 0 })
    expect(models).toEqual([])
    expect(errors.page).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('the conversation is usable and dismissible on a narrow screen', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    await page.getByRole('link', { name: /Have something in mind/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Start a conversation', exact: true })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('textbox', { name: 'Subject', exact: true })).toBeEditable()
    expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
    await dialog.getByRole('link', { name: 'Write an email', exact: true }).scrollIntoViewIfNeeded()
    await expect(dialog.getByRole('button', { name: 'Close conversation', exact: true })).toBeInViewport()
    await dialog.getByRole('button', { name: 'Close conversation', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Enter my workspace', exact: true })).toBeVisible()
  })
})
