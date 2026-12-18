import { expect, test } from '@playwright/test'

test.describe('portfolio content remains reachable outside the studio', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('the photo-free entry provides work and contact routes without entering 3D', async ({ page }, testInfo) => {
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Software Developer')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('AI Engineer')
    await expect(page.getByLabel('Current time in India', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open desktop', exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: /Have something in mind/ })).toHaveAttribute('href', '/contact')
    await expect(page.locator('img[src*="/images/hari.webp"]')).toHaveCount(0)
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0)
    await expect(page.locator('a[href$="hari-k-resume.pdf"]')).toHaveCount(0)
    await expect(page.locator('canvas')).toHaveCount(0)
    await page.screenshot({ path: testInfo.outputPath('portfolio-studio-entry.png'), fullPage: true })

    await page.getByRole('link', { name: /Selected work/ }).click()
    await expect(page).toHaveURL(/\/work$/)
    const liveProducts = page.getByRole('region', { name: 'Live products', exact: true })
    await expect(liveProducts.locator('article')).toHaveCount(3)
    await expect(liveProducts.getByRole('heading', { name: /PulsePoll/ })).toBeVisible()
    await expect(liveProducts.getByRole('heading', { name: /Loop/ })).toBeVisible()
    await expect(liveProducts.getByRole('heading', { name: /RetailIQ/ })).toBeVisible()
    await expect(liveProducts.getByText('Live', { exact: true })).toHaveCount(3)
    await expect(liveProducts.getByRole('link', { name: 'Try the live product', exact: true })).toHaveAttribute('href', 'https://pulsepoll-live.onrender.com/')
    await expect(page.getByRole('link', { name: 'Read case study', exact: true })).toHaveCount(8)
    await expect(page.locator('canvas')).toHaveCount(0)
  })

  test('a phone can enter the desktop and reach readable project and contact content', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    await expect(page.getByRole('button', { name: 'Enter my workspace', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Open desktop', exact: true }).click()
    const dock = page.getByRole('navigation', { name: 'Application dock' })
    await dock.getByRole('button', { name: 'Open Projects', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Projects', exact: true }).getByRole('heading', { level: 4 })).toHaveCount(8)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await page.screenshot({ path: testInfo.outputPath('portfolio-studio-phone.png'), fullPage: true })
    await dock.getByRole('button', { name: 'Open Contact', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Contact', exact: true }).getByRole('link', { name: 'Write an email', exact: true })).toHaveAttribute('href', /^mailto:/)
    await expect(page.locator('canvas')).toHaveCount(0)
  })
})

test('PulsePoll case study separates proof from limitations and links the real product', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/work/pulsepoll', { waitUntil: 'networkidle' })
  await expect(page.getByText('What you can inspect')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Limits, stated plainly' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Try the live product/ })).toHaveAttribute('href', 'https://pulsepoll-live.onrender.com/')
  await expect(page.locator('img[src="/images/projects/pulsepoll/architecture.svg"]')).toBeVisible()
})
