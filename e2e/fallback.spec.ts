import { test, expect, type Page } from '@playwright/test'
import { collectErrors, disableWebGL2, officeSceneChunks } from './helpers'

/** Every capability gate provides the same useful DOM apps with no 3D cost. */
async function expectAccessibleDesktop(page: Page, path = '/workspace') {
  const errors = collectErrors(page)
  const requested: string[] = []
  const sceneChunks = officeSceneChunks()
  expect(sceneChunks.length, 'production manifest must identify the lazy office scene').toBeGreaterThan(0)
  page.on('request', request => requested.push(request.url()))
  await page.goto(path, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Enter my workspace', exact: true }).click()
  await expect(page.getByRole('navigation', { name: 'Application dock' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Application dock' }).getByRole('button', { name: 'Open Projects', exact: true }).click()
  const projects = page.getByRole('dialog', { name: 'Projects', exact: true })
  await expect(projects.getByRole('heading', { level: 4 })).toHaveCount(8)
  await projects.getByRole('textbox', { name: 'Search projects', exact: true }).fill('PulsePoll')
  await projects.getByRole('button').filter({ has: page.getByRole('heading', { name: 'PulsePoll', exact: true }) }).click()
  await expect(page.getByRole('dialog', { name: 'PulsePoll — live polling that recovers', exact: true }).getByRole('link', { name: 'Full case study', exact: true })).toHaveAttribute('href', '/work/pulsepoll')
  // Give any mistakenly scheduled prewarm time to run before checking resources.
  await page.waitForTimeout(1200)
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(requested.filter(url => /\.(glb|gltf|bin)(?:\?|$)|\/models\/studio\//.test(url))).toEqual([])
  expect(requested.filter(url => sceneChunks.some(chunk => url.includes(chunk))), 'fallback must not fetch production WebGL chunks').toEqual([])
  expect(errors.page).toEqual([])
  expect(errors.console).toEqual([])
  expect(errors.failedRequests).toEqual([])
}

test.describe('fallback: reduced motion', () => {
  test('the studio opens its full DOM desktop with zero WebGL downloads', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
    await expectAccessibleDesktop(page)
  })
})

test.describe('fallback: no WebGL2', () => {
  test('the studio remains usable without a graphics context', async ({ page }) => {
    await disableWebGL2(page)
    await expectAccessibleDesktop(page)
  })
})

test.describe('fallback: phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  test('a small touch viewport gets all projects without 3D', async ({ page }) => {
    await expectAccessibleDesktop(page)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  })
})

test.describe('fallback: Save-Data', () => {
  test('the compatible workspace route also respects data saving', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', { configurable: true, get: () => ({ saveData: true }) })
    })
    await expectAccessibleDesktop(page, '/workspace')
  })
})

test.describe('fallback: limited hardware', () => {
  for (const [property, value] of [['hardwareConcurrency', 2], ['deviceMemory', 2]] as const) {
    test(`${property} respects the device budget`, async ({ page }) => {
      await page.addInitScript(([name, budget]) => {
        Object.defineProperty(navigator, name, { configurable: true, get: () => budget })
      }, [property, value] as const)
      await expectAccessibleDesktop(page)
    })
  }
})

test.describe('fallback: office asset unavailable', () => {
  test('a failed model opens the DOM workspace instead of stranding the visitor', async ({ page }) => {
    const pageErrors: string[] = []
    let attempted = false
    page.on('pageerror', error => pageErrors.push(error.message))
    await page.route('**/models/studio/hari-office-v6.glb', route => { attempted = true; return route.abort() })
    await page.goto('/workspace')
    await page.getByRole('button', { name: 'Enter my workspace', exact: true }).click()
    await expect(page.getByRole('navigation', { name: 'Application dock' })).toBeVisible({ timeout: 30_000 })
    expect(attempted, 'the failure test must actually attempt a model load').toBe(true)
    await expect(page.getByText('This part didn’t load')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Skip to desktop', exact: true })).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Application dock' }).getByRole('button', { name: 'Open Projects', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Projects', exact: true })).toBeVisible()
    // Drei may surface its rejected loader promise outside React. Only that
    // expected asset failure is allowed; unrelated crashes remain failures.
    expect(pageErrors.filter(message => !/Could not load .*hari-office-v6\.glb/.test(message))).toEqual([])
  })
})
