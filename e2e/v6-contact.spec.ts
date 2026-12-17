import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { collectErrors } from './helpers'

test.describe('studio correspondence', () => {
  test('the studio opens a conversation in place, keeps typing inside it and restores keyboard focus', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const errors = collectErrors(page)
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const trigger = page.getByRole('link', { name: /Have something in mind/ })
    await expect(trigger).toHaveAttribute('href', '/contact')
    await trigger.focus()
    await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Start a conversation', exact: true })
    await expect(dialog.getByRole('heading', { name: 'Have something in mind?', exact: true })).toBeVisible()
    await expect(page).toHaveURL(/\/workspace$/)
    const message = dialog.getByLabel('Your message', { exact: true })
    await message.fill('Hi Hari,\nI’d like to discuss a role.')
    await message.press('Enter')
    await expect(dialog).toBeVisible()
    await expect(message).toBeFocused()
    const close = dialog.getByRole('button', { name: 'Close conversation', exact: true })
    await close.focus()
    await page.keyboard.press('Shift+Tab')
    expect(await dialog.evaluate(element => element.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(errors.page).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('the contact route keeps real contact paths usable without JavaScript', async ({ browser, baseURL, request }) => {
    const response = await request.get('/contact')
    expect(response.ok()).toBe(true)
    const html = await response.text()
    expect(html).toContain('Have something')
    expect(html).toContain('mailto:hari.dharmaraj18@gmail.com')
    expect(html).toContain('https://github.com/HXRIkumar')
    expect(html).toContain('https://www.linkedin.com/in/hari-k-83569a31b/')
    const context = await browser.newContext({ baseURL, javaScriptEnabled: false })
    try {
      const page = await context.newPage()
      await page.goto('/contact', { waitUntil: 'networkidle' })
      await expect(page.getByRole('heading', { level: 1, name: 'Have something in mind?' })).toBeVisible()
      await expect(page.getByRole('link', { name: 'Write an email', exact: true })).toHaveAttribute('href', /^mailto:hari\.dharmaraj18@gmail\.com\?/)
      await expect(page.getByRole('link', { name: 'Back to the room', exact: true })).toHaveAttribute('href', '/workspace')
      await expect(page.getByRole('link', { name: /View selected work/ })).toHaveAttribute('href', '/work')
      await expect(page.locator('canvas')).toHaveCount(0)
    } finally {
      await context.close()
    }
  })

  test('intent-specific drafts are editable, preserved while switching, and never submitted by the site', async ({ page }) => {
    const errors = collectErrors(page)
    const writes: string[] = []
    page.on('request', request => {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method())) writes.push(request.url())
    })
    await page.goto('/contact', { waitUntil: 'networkidle' })
    const intents = page.getByRole('group', { name: 'What would you like to discuss?', exact: true })
    await expect(intents.getByRole('button', { name: 'A role', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await page.getByLabel('Subject', { exact: true }).fill('Product engineer & AI — a conversation')
    await page.getByLabel('Your message', { exact: true }).fill('Hi Hari,\nOur team is building an accessible research tool.\nCould we discuss it?')
    await intents.getByRole('button', { name: 'A project', exact: true }).click()
    await expect(page.getByLabel('Subject', { exact: true })).toHaveValue('A project to explore together')
    await page.getByLabel('Your message', { exact: true }).fill('A separate project draft.')
    await intents.getByRole('button', { name: 'A role', exact: true }).click()
    await expect(page.getByLabel('Subject', { exact: true })).toHaveValue('Product engineer & AI — a conversation')
    await expect(page.getByLabel('Your message', { exact: true })).toHaveValue('Hi Hari,\nOur team is building an accessible research tool.\nCould we discuss it?')
    const href = await page.getByRole('link', { name: 'Write an email', exact: true }).getAttribute('href')
    expect(href).not.toBeNull()
    if (!href) throw new Error('The mail draft has no destination')
    const draft = new URL(href)
    expect(draft.protocol).toBe('mailto:')
    expect(draft.pathname).toBe('hari.dharmaraj18@gmail.com')
    expect(draft.searchParams.get('subject')).toBe('Product engineer & AI — a conversation')
    expect(draft.searchParams.get('body')).toContain('accessible research tool')
    await expect(page.getByText(/You review and send it there/)).toBeVisible()
    await page.getByLabel('Your message', { exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/contact$/)
    expect(writes).toEqual([])
    expect(errors.page).toEqual([])
    expect(errors.failedRequests).toEqual([])
    await page.reload({ waitUntil: 'networkidle' })
    await expect(page.getByLabel('Subject', { exact: true })).toHaveValue('Let’s talk about a role')
  })

  test('copy email confirms only after clipboard success', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (text: string) => { document.documentElement.dataset.copiedAddress = text } },
      })
    })
    await page.goto('/contact', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Copy email', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Email copied', exact: true })).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Email address copied.')
    expect(await page.locator('html').getAttribute('data-copied-address')).toBe('hari.dharmaraj18@gmail.com')
  })

  test('clipboard denial retains the real address and explains the fallback', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async () => { throw new Error('Clipboard denied for this test') } },
      })
    })
    await page.goto('/contact', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Copy email', exact: true }).click()
    await expect(page.getByRole('status')).toContainText('Copy wasn’t available. Select the address above')
    await expect(page.getByRole('button', { name: 'Copy email', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: /Hari K hari\.dharmaraj18@gmail\.com/ })).toHaveAttribute('href', 'mailto:hari.dharmaraj18@gmail.com')
  })

  test('a small phone has readable controls, no scene downloads and an accessible reduced-motion route', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const requested: string[] = []
    page.on('request', request => requested.push(request.url()))
    await page.goto('/contact', { waitUntil: 'networkidle' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const intents = page.getByRole('group', { name: 'What would you like to discuss?', exact: true })
    for (const button of await intents.getByRole('button').all()) {
      const bounds = await button.boundingBox()
      if (!bounds) throw new Error('A conversation intent has no touch target')
      expect(bounds.height).toBeGreaterThanOrEqual(44)
      expect(bounds.width).toBeGreaterThanOrEqual(44)
    }
    await intents.getByRole('button', { name: 'Just hello', exact: true }).click()
    await expect(page.getByLabel('Subject', { exact: true })).toHaveValue('Hello from your portfolio')
    await page.getByRole('link', { name: 'Write an email', exact: true }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('link', { name: 'Write an email', exact: true })).toBeVisible()
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
    expect(scan.violations.map(violation => ({ id: violation.id, targets: violation.nodes.map(node => node.target) }))).toEqual([])
    expect(requested.filter(url => /\.(glb|gltf|bin)(?:\?|$)|\/models\/studio\//i.test(url))).toEqual([])
    await page.screenshot({ path: testInfo.outputPath('contact-phone.png'), fullPage: true })
  })
})
