import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { collectErrors, disableWebGL2 } from './helpers'

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const pulse = 'PulsePoll — live polling that recovers'

async function finder(page: Page) {
  await page
    .getByRole('navigation', { name: 'Application dock' })
    .getByRole('button', { name: 'Open Projects', exact: true })
    .click()
  return page.getByRole('dialog', { name: 'Projects', exact: true })
}

test.describe('v6: purposeful desktop', () => {
  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
  })

  test('Start here is server-rendered, leads to evidence, and does not need WebGL', async ({
    page,
    request,
  }) => {
    const html = await (await request.get('/os')).text()
    expect(html).toContain('Good software starts')
    expect(html).toContain('PulsePoll')
    expect(html).toContain('RetailIQ')
    await disableWebGL2(page)
    const errors = collectErrors(page)
    const requested: string[] = []
    page.on('request', (entry) => requested.push(entry.url()))
    await page.goto('/os', { waitUntil: 'networkidle' })
    const start = page.getByRole('dialog', { name: 'Start here', exact: true })
    await expect(start).toBeVisible()
    await expect(
      start.getByText('AI & Forward Deployed Engineer', { exact: true }),
    ).toBeVisible()
    await expect(
      start.getByText(/I ship LLM features and customer integrations to production/),
    ).toBeVisible()
    await expect(
      start
        .getByRole('button')
        .filter({ has: page.getByRole('heading', { name: 'PulsePoll', exact: true }) }),
    ).toBeVisible()
    const scan = await new AxeBuilder({ page }).withTags(wcag).analyze()
    expect(
      scan.violations.map((issue) => ({
        id: issue.id,
        nodes: issue.nodes.map((node) => node.target),
      })),
    ).toEqual([])
    await start
      .getByRole('button')
      .filter({ has: page.getByRole('heading', { name: 'PulsePoll', exact: true }) })
      .click()
    const detail = page.getByRole('dialog', { name: pulse, exact: true })
    await expect(detail).toBeVisible()
    await expect(
      detail.getByRole('link', { name: 'Full case study', exact: true }),
    ).toHaveAttribute('href', '/work/pulsepoll')
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(requested.filter((url) => /\.(?:glb|gltf|bin)(?:\?|$)/.test(url))).toEqual([])
    expect(errors.page).toEqual([])
  })

  test('Finder changes views, sorts, searches and keeps its collection state while minimized', async ({
    page,
  }) => {
    await page.goto('/os', { waitUntil: 'networkidle' })
    const projects = await finder(page)
    await projects.getByRole('button', { name: 'List view', exact: true }).click()
    await expect(
      projects.getByRole('table', { name: 'Portfolio projects' }),
    ).toBeVisible()
    await projects
      .getByRole('combobox', { name: 'Sort projects', exact: true })
      .selectOption('name')
    const names = await projects.locator('tbody th strong').allTextContents()
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
    await projects
      .getByRole('textbox', { name: 'Search projects', exact: true })
      .fill('Redis')
    await expect(projects.locator('tbody tr')).toHaveCount(1)
    await expect(projects.locator('tbody')).toContainText('PulsePoll')
    await projects.getByRole('button', { name: 'Minimize Projects', exact: true }).click()
    await finder(page)
    await expect(
      projects.getByRole('textbox', { name: 'Search projects', exact: true }),
    ).toHaveValue('Redis')
    await expect(
      projects.getByRole('button', { name: 'List view', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await projects.getByRole('textbox', { name: 'Search projects', exact: true }).fill('')
    await projects.getByRole('button', { name: 'Gallery view', exact: true }).click()
    await expect(projects.locator('.mac-project-grid')).toBeVisible()
    await expect(projects.getByRole('table')).toHaveCount(0)
  })

  test('Quick Look has evidence, limits, an Escape focus return and a real project action', async ({
    page,
  }) => {
    await page.goto('/os', { waitUntil: 'networkidle' })
    const projects = await finder(page)
    const card = projects.getByRole('button', { name: `Open ${pulse}`, exact: true })
    await card.focus()
    await card.press('Space')
    const preview = page.getByRole('dialog', {
      name: `Quick Look: ${pulse}`,
      exact: true,
    })
    await expect(preview).toBeVisible()
    const closePreview = preview.getByRole('button', { name: 'Close Quick Look', exact: true })
    const openProject = preview.getByRole('button', { name: 'Open project', exact: true })
    await closePreview.focus()
    await page.keyboard.press('Shift+Tab')
    await expect(openProject).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(closePreview).toBeFocused()
    await expect(
      preview.getByText('Full-stack / Realtime Systems Engineer', { exact: true }),
    ).toBeVisible()
    await preview.getByText('Scope & current limits', { exact: true }).click()
    await expect(
      preview.getByText(
        'The Render free service can cold-start and does not provide an SLA.',
        { exact: true },
      ),
    ).toBeVisible()
    const scan = await new AxeBuilder({ page }).withTags(wcag).analyze()
    expect(
      scan.violations.map((issue) => ({
        id: issue.id,
        nodes: issue.nodes.map((node) => node.target),
      })),
    ).toEqual([])
    await page.keyboard.press('Escape')
    await expect(preview).toHaveCount(0)
    await expect(projects).toBeVisible()
    await expect(card).toBeFocused()
    await projects
      .getByRole('button', { name: `Quick Look: ${pulse}`, exact: true })
      .click()
    await preview.getByRole('button', { name: 'Open project', exact: true }).click()
    await expect(preview).toHaveCount(0)
    const detail = page.getByRole('dialog', { name: pulse, exact: true })
    await expect(detail).toBeVisible()
    await expect(detail.getByRole('button', { name: pulse, exact: true })).toBeFocused()
  })

  test('Finder and Window menus execute context-specific actions', async ({ page }) => {
    await page.goto('/os', { waitUntil: 'networkidle' })
    const projects = await finder(page)
    const menuBar = page.getByRole('navigation', { name: 'Desktop menu', exact: true })
    await menuBar.getByRole('button', { name: 'Finder menu', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Find in workspace', exact: false }).click()
    await expect(
      page.getByRole('dialog', { name: 'Search the workspace', exact: true }),
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await menuBar.getByRole('button', { name: 'View', exact: true }).click()
    await page.getByRole('menuitemradio', { name: 'As list', exact: true }).click()
    await expect(
      projects.getByRole('button', { name: 'List view', exact: true }),
    ).toHaveAttribute('aria-pressed', 'true')
    await menuBar.getByRole('button', { name: 'Window', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Minimize window', exact: true }).click()
    await expect(projects).toBeHidden()
    await menuBar.getByRole('button', { name: 'Window', exact: true }).click()
    await page.getByRole('menuitemradio', { name: 'Projects', exact: true }).click()
    await expect(projects).toBeVisible()
    await menuBar.getByRole('button', { name: 'File', exact: true }).click()
    await page.getByRole('menuitem', { name: 'New conversation', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Contact', exact: true })).toBeVisible()
  })

  test('Start here, list and Quick Look fit a small touch screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.goto('/os', { waitUntil: 'networkidle' })
    const start = page.getByRole('dialog', { name: 'Start here', exact: true })
    await expect(start).toBeVisible()
    expect(
      await start.evaluate((element) => element.scrollWidth <= element.clientWidth),
    ).toBe(true)
    const projects = await finder(page)
    await projects.getByRole('button', { name: 'List view', exact: true }).click()
    expect(
      await projects
        .locator('.mac-window-scroll')
        .evaluate((element) => element.scrollWidth <= element.clientWidth),
    ).toBe(true)
    await projects
      .getByRole('button', { name: `Quick Look: ${pulse}`, exact: true })
      .click()
    const preview = page.getByRole('dialog', {
      name: `Quick Look: ${pulse}`,
      exact: true,
    })
    await expect(preview).toBeVisible()
    expect(
      await preview.evaluate((element) => element.scrollWidth <= element.clientWidth),
    ).toBe(true)
    const bounds = await preview.boundingBox()
    expect(bounds).not.toBeNull()
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    ).toBe(true)
    await preview.getByRole('button', { name: 'Close Quick Look', exact: true }).click()
    await expect(preview).toHaveCount(0)
  })
})
