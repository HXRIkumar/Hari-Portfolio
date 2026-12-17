import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { collectErrors, desktopCodeChunks, disableWebGL2, instrumentWebGLProbe, officeSceneChunks, studioAppChunks, webGLProbeMetrics } from './helpers'

const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

function dock(page: Page) {
  return page.getByRole('navigation', { name: 'Application dock' })
}

async function openApp(page: Page, name: string) {
  if (name === 'About Hari') {
    await page.getByRole('navigation', { name: 'Desktop menu' }).getByRole('button', { name: 'Go', exact: true }).click()
    await page.getByRole('menuitem', { name: 'About Hari', exact: true }).click()
  } else {
    await dock(page).getByRole('button', { name: `Open ${name}`, exact: true }).click()
  }
  const window = page.getByRole('dialog', { name, exact: true })
  await expect(window).toBeVisible()
  await window.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished.catch(() => undefined)))
  })
  return window
}

async function openDesktop(page: Page) {
  await page.goto('/os', { waitUntil: 'networkidle' })
  await expect(dock(page)).toBeVisible()
  // The visitor starts with useful work. These lifecycle tests then close that
  // welcome window explicitly so their isolated window-count assertions remain meaningful.
  const start = page.getByRole('dialog', { name: 'Start here', exact: true })
  await expect(start).toBeVisible()
  await start.getByRole('button', { name: 'Close Start here', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

async function expectWithinViewport(page: Page, element: Locator) {
  const bounds = await element.boundingBox()
  const viewport = page.viewportSize()
  expect(bounds).not.toBeNull()
  expect(viewport).not.toBeNull()
  if (!bounds || !viewport) return
  expect(bounds.x).toBeGreaterThanOrEqual(-1)
  expect(bounds.y).toBeGreaterThanOrEqual(-1)
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1)
  expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height + 1)
}

function modelRequests(urls: string[]) {
  return urls.filter(url => /\.(glb|gltf|bin)(?:\?|$)|\/models\/studio\//i.test(url))
}

function summarizeAxe(violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']) {
  return violations.map(violation => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.map(node => node.target.join(' ')),
  }))
}

test.describe('studio: desktop windows', () => {
  test('an untouched landing never probes WebGL and room intent checks and releases it only once', async ({ page }) => {
    await instrumentWebGLProbe(page, true)
    const sceneChunks = officeSceneChunks()
    expect(sceneChunks.length).toBeGreaterThan(0)
    const requested: string[] = []
    page.on('request', request => requested.push(request.url()))
    let release: (() => void) | undefined
    const waiting = new Promise<void>(resolve => { release = resolve })
    await page.route(url => sceneChunks.some(chunk => url.pathname.endsWith(chunk)), async route => {
      await waiting
      await route.abort()
    })
    try {
      await page.goto('/workspace', { waitUntil: 'networkidle' })
      await page.waitForTimeout(1200)
      expect(await webGLProbeMetrics(page)).toEqual({ probes: 0, releases: 0 })
      expect(requested.filter(url => sceneChunks.some(chunk => url.includes(chunk)))).toEqual([])
      const explore = page.getByRole('button', { name: 'Explore — manual camera', exact: true })
      await explore.focus()
      await explore.press('Enter')
      await expect.poll(() => webGLProbeMetrics(page)).toEqual({ probes: 1, releases: 1 })
      await expect.poll(() => requested.some(url => sceneChunks.some(chunk => url.includes(chunk)))).toBe(true)
      await explore.press('Enter')
      await page.getByRole('button', { name: 'Automatic camera', exact: true }).press('Enter')
      expect(await webGLProbeMetrics(page)).toEqual({ probes: 1, releases: 1 })
    } finally {
      release?.()
    }
  })

  test('an unsupported intent-time probe reaches the desktop promptly without 3D downloads', async ({ page }) => {
    await instrumentWebGLProbe(page)
    const requested: string[] = []
    const sceneChunks = officeSceneChunks()
    expect(sceneChunks.length).toBeGreaterThan(0)
    page.on('request', request => requested.push(request.url()))
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    expect(await webGLProbeMetrics(page)).toEqual({ probes: 0, releases: 0 })
    // Body Enter enters while capability is still pending; this must not wait
    // for the network-error timeout or optimistically mount the scene.
    await page.keyboard.press('Enter')
    await expect(dock(page)).toBeVisible({ timeout: 5000 })
    expect(await webGLProbeMetrics(page)).toEqual({ probes: 1, releases: 0 })
    await expect(page.getByRole('button', { name: 'Skip to desktop', exact: true })).toHaveCount(0)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
    expect(requested.filter(url => sceneChunks.some(chunk => url.includes(chunk)))).toEqual([])
  })

  test('direct desktop never probes WebGL even when its content is used', async ({ page }) => {
    await instrumentWebGLProbe(page)
    await openDesktop(page)
    await openApp(page, 'Projects')
    expect(await webGLProbeMetrics(page)).toEqual({ probes: 0, releases: 0 })
  })

  test('the landing defers desktop code until explicit entry intent', async ({ page }) => {
    const requested: string[] = []
    const desktopChunks = desktopCodeChunks()
    expect(desktopChunks.length).toBeGreaterThan(0)
    page.on('request', request => requested.push(request.url()))
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1200)
    expect(requested.filter(url => desktopChunks.some(chunk => url.includes(chunk)))).toEqual([])
    await expect(dock(page)).toHaveCount(0)
    // Focusing the explicit bypass warms the chunk without warming the room.
    const bypass = page.getByRole('button', { name: 'Open desktop', exact: true })
    await bypass.focus()
    await expect.poll(() => requested.some(url => desktopChunks.some(chunk => url.includes(chunk)))).toBe(true)
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    await bypass.press('Enter')
    await expect(dock(page)).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
  })

  test('a slow desktop download offers accessible content links before it finishes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const desktopChunks = desktopCodeChunks()
    expect(desktopChunks.length).toBeGreaterThan(0)
    let release: (() => void) | undefined
    const waiting = new Promise<void>(resolve => { release = resolve })
    await page.route(url => desktopChunks.some(chunk => url.pathname.endsWith(chunk)), async route => {
      await waiting
      await route.continue()
    })
    try {
      await page.goto('/workspace', { waitUntil: 'networkidle' })
      await page.getByRole('button', { name: 'Open desktop', exact: true }).click()
      await expect(page.getByRole('status')).toContainText('Opening the desktop')
      const links = page.getByRole('navigation', { name: 'Portfolio without the desktop', exact: true })
      await expect(links.getByRole('link', { name: 'Read the case studies', exact: true })).toHaveAttribute('href', '/work')
      await expect(links.getByRole('link', { name: 'Contact Hari', exact: true })).toHaveAttribute('href', '/contact')
      const scan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
      expect(summarizeAxe(scan.violations)).toEqual([])
    } finally {
      release?.()
    }
    await expect(dock(page)).toBeVisible()
  })

  test('a failed desktop chunk preserves a keyboard path to real portfolio pages', async ({ page, browserName }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const desktopChunks = desktopCodeChunks()
    expect(desktopChunks.length).toBeGreaterThan(0)
    await page.route(url => desktopChunks.some(chunk => url.pathname.endsWith(chunk)), route => route.abort())
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const bypass = page.getByRole('button', { name: 'Open desktop', exact: true })
    await bypass.focus()
    await bypass.press('Enter')
    const heading = page.getByRole('heading', { name: 'The desktop couldn’t open.', exact: true })
    await expect(heading).toBeVisible()
    await expect(heading).toBeFocused()
    const links = page.getByRole('navigation', { name: 'Portfolio without the desktop', exact: true })
    await expect(links.getByRole('link', { name: 'Contact Hari', exact: true })).toHaveAttribute('href', '/contact')
    const scan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(scan.violations)).toEqual([])
    // Safari's default macOS preference skips ordinary links on Tab. Option+Tab
    // visits every interactive element without changing native anchor semantics.
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
    const work = links.getByRole('link', { name: 'Read the case studies', exact: true })
    await expect(work).toBeFocused()
    await work.press('Enter')
    await expect(page).toHaveURL(/\/work$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('the direct desktop still sends server-rendered dock controls', async ({ request }) => {
    const response = await request.get('/os')
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain('aria-label="Application dock"')
    expect(html).toContain('aria-label="Open Projects"')
  })

  test('an idle homepage and Open desktop bypass stay free of models and 3D chunks', async ({ page }) => {
    const requested: string[] = []
    const sceneChunks = officeSceneChunks()
    expect(sceneChunks.length).toBeGreaterThan(0)
    page.on('request', request => requested.push(request.url()))
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    // Catch the former delayed automatic scene mount, even on capable desktops.
    await page.waitForTimeout(1200)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
    expect(requested.filter(url => sceneChunks.some(chunk => url.includes(chunk)))).toEqual([])
    // A pointer move intentionally warms the new auto camera; use the keyboard
    // bypass to verify visitors can still skip WebGL without requesting it.
    const bypass = page.getByRole('button', { name: 'Open desktop', exact: true })
    await bypass.focus()
    await bypass.press('Enter')
    await expect(dock(page)).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Start here', exact: true })).toBeVisible()
    await openApp(page, 'Projects')
    await page.waitForTimeout(1200)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
    expect(requested.filter(url => sceneChunks.some(chunk => url.includes(chunk)))).toEqual([])
    await expect(page.getByRole('button', { name: 'Return desktop to the MacBook', exact: true })).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Desktop menu' }).getByRole('button', { name: 'View', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: 'Fit to MacBook', exact: true })).toHaveCount(0)
    await expect(page.getByRole('menuitem', { name: 'Show desktop', exact: true })).toBeVisible()
  })

  test('direct desktop entry is usable without downloading the room or a portrait', async ({ page }) => {
    const errors = collectErrors(page)
    const requested: string[] = []
    page.on('request', request => requested.push(request.url()))
    await openDesktop(page)
    await openApp(page, 'About Hari')
    await expect(page.getByText('Hello, I’m Hari', { exact: false })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
    expect(requested.filter(url => decodeURIComponent(url).includes('/images/hari.webp'))).toEqual([])
    await expect(page.locator('img[src*="/images/hari.webp"]')).toHaveCount(0)
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('launch, minimize, restore and close preserve work and return keyboard focus', async ({ page }) => {
    await openDesktop(page)
    const terminal = await openApp(page, 'Terminal')
    const command = terminal.getByRole('textbox', { name: 'Terminal command' })
    await command.fill('whoami')
    await command.press('Enter')
    await expect(terminal.getByRole('log', { name: 'Terminal output' })).toContainText('Hari K')

    await terminal.getByRole('button', { name: 'Minimize Terminal', exact: true }).click()
    await expect(terminal).not.toBeVisible()
    await expect(dock(page).getByRole('button', { name: 'Open Terminal', exact: true })).toBeFocused()

    await openApp(page, 'Terminal')
    await expect(terminal.getByRole('log', { name: 'Terminal output' })).toContainText('Hari K')
    await expect(terminal).toHaveCount(1)
    await terminal.getByRole('button', { name: 'Close Terminal', exact: true }).click()
    await expect(terminal).toHaveCount(0)
    await expect(dock(page).getByRole('button', { name: 'Open Terminal', exact: true })).toBeFocused()

    await openApp(page, 'Terminal')
    await expect(terminal.getByRole('log', { name: 'Terminal output' })).toBeEmpty()
  })

  test('a window maximizes and restores to its previous size', async ({ page }) => {
    await openDesktop(page)
    const window = await openApp(page, 'Projects')
    // Measure settled geometry; Anime.js scales the opening window from 97%.
    await window.evaluate(async element => {
      await Promise.all(element.getAnimations().map(animation => animation.finished.catch(() => undefined)))
    })
    const original = await window.boundingBox()
    expect(original).not.toBeNull()
    await window.getByRole('button', { name: 'Maximize Projects', exact: true }).click()
    await expect(window.getByRole('button', { name: 'Restore Projects', exact: true })).toBeVisible()
    await expect.poll(async () => (await window.boundingBox())?.width ?? 0).toBeGreaterThan(original?.width ?? 0)
    await expectWithinViewport(page, window)

    await window.getByRole('button', { name: 'Restore Projects', exact: true }).click()
    await expect(window.getByRole('button', { name: 'Maximize Projects', exact: true })).toBeVisible()
    await expect.poll(async () => Math.abs(((await window.boundingBox())?.width ?? 0) - (original?.width ?? 0))).toBeLessThan(3)
  })

  test('show desktop hides every open window and the dock restores an app', async ({ page }) => {
    await openDesktop(page)
    await openApp(page, 'Projects')
    await openApp(page, 'Contact')
    const view = page.getByRole('navigation', { name: 'Desktop menu' }).getByRole('button', { name: 'View', exact: true })
    await view.click()
    await page.getByRole('menuitem', { name: 'Show desktop', exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(view).toBeFocused()
    await expect(page.getByRole('button', { name: 'My projects', exact: true })).toBeVisible()
    await openApp(page, 'Projects')
    await expect(page.getByRole('dialog')).toHaveCount(1)
  })

  test('project search and filters lead to real evidence and the live product link', async ({ page }) => {
    await openDesktop(page)
    const projects = await openApp(page, 'Projects')
    const search = projects.getByRole('textbox', { name: 'Search projects', exact: true })
    await search.fill('a-project-that-does-not-exist')
    await expect(projects.getByRole('heading', { name: 'No matching projects', exact: true })).toBeVisible()
    await projects.getByRole('button', { name: 'Show all projects', exact: true }).click()
    await expect(search).toHaveValue('')

    await projects.getByRole('button', { name: 'Live & demos', exact: true }).click()
    await expect(projects.getByRole('button', { name: 'Live & demos', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(projects.getByRole('heading', { name: 'PulsePoll', exact: true })).toBeVisible()
    await expect(projects.getByRole('heading', { name: 'ContentOps', exact: true })).toBeVisible()
    await expect(projects.getByRole('heading', { name: 'RetailIQ', exact: true })).toBeVisible()
    await expect(projects.getByRole('heading', { name: 'TalentGraph AI', exact: true })).toHaveCount(0)

    await projects.getByRole('button', { name: 'AI systems', exact: true }).click()
    await expect(projects.getByRole('heading', { name: 'TalentGraph AI', exact: true })).toBeVisible()
    await expect(projects.getByRole('heading', { name: 'PulsePoll', exact: true })).toHaveCount(0)

    await projects.getByRole('button', { name: 'All work', exact: true }).click()
    await search.fill('PulsePoll')
    const card = projects.getByRole('button').filter({ has: page.getByRole('heading', { name: 'PulsePoll', exact: true }) })
    await expect(card).toHaveCount(1)
    await card.click()
    const detail = page.getByRole('dialog', { name: 'PulsePoll — live polling that recovers', exact: true })
    await expect(detail).toBeVisible()
    await expect(detail.getByRole('heading', { name: 'The problem', exact: true })).toBeVisible()
    await expect(detail.getByText(/keep every accepted vote correct/)).toBeVisible()
    await expect(detail.getByRole('link', { name: 'Try the live product', exact: true }).first()).toHaveAttribute('href', 'https://pulsepoll-live.onrender.com/')
    await expect(detail.getByRole('link', { name: 'Full case study', exact: true })).toHaveAttribute('href', '/work/pulsepoll')
    await detail.getByText('Scope & current limits', { exact: true }).click()
    await expect(detail.getByText('One vote per browser is not the same as one vote per person.', { exact: true })).toBeVisible()
  })

  test('Terminal explains commands, identifies Hari and handles an unknown command', async ({ page }) => {
    await openDesktop(page)
    const terminal = await openApp(page, 'Terminal')
    const command = terminal.getByRole('textbox', { name: 'Terminal command' })
    const output = terminal.getByRole('log', { name: 'Terminal output' })
    await command.fill('help')
    await command.press('Enter')
    await expect(output).toContainText('whoami')
    await expect(output).toContainText('open <app>')
    await command.fill('whoami')
    await command.press('Enter')
    await expect(output).toContainText('Hari K')
    await command.fill('does-not-exist')
    await command.press('Enter')
    await expect(output).toContainText('Command not found: does-not-exist')
    await command.fill('clear')
    await command.press('Enter')
    await expect(output).toBeEmpty()
    await expect(command).toHaveValue('')
  })

  test('Control Center switches appearance and remains keyboard dismissible', async ({ page }) => {
    await openDesktop(page)
    const controls = page.getByRole('button', { name: 'Control Center', exact: true })
    await controls.click()
    const light = page.getByRole('button', { name: 'Light', exact: true })
    const dark = page.getByRole('button', { name: 'Dark', exact: true })
    await expect(light).toHaveAttribute('aria-pressed', 'true')
    await dark.click()
    await expect(dark).toHaveAttribute('aria-pressed', 'true')
    await expect(light).toHaveAttribute('aria-pressed', 'false')
    await light.click()
    await expect(light).toHaveAttribute('aria-pressed', 'true')
    await expect(dark).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Escape')
    await expect(light).not.toBeVisible()
    await expect(controls).toHaveAttribute('aria-expanded', 'false')
  })

  test('appearance and display brightness survive a page reload', async ({ page }) => {
    await openDesktop(page)
    const about = await openApp(page, 'About Hari')
    const surface = about.locator('.mac-window-scroll')
    const lightBackground = await surface.evaluate(element => getComputedStyle(element).backgroundColor)
    await page.getByRole('button', { name: 'Control Center', exact: true }).click()
    await page.getByRole('button', { name: 'Dark', exact: true }).click()
    await expect.poll(() => surface.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(lightBackground)
    const brightness = page.getByRole('slider', { name: 'Display brightness', exact: true })
    await brightness.focus()
    await brightness.press('Home')
    await brightness.press('ArrowRight')
    await expect(brightness).toHaveValue('66')
    await page.reload({ waitUntil: 'networkidle' })
    await openApp(page, 'About Hari')
    await page.getByRole('button', { name: 'Control Center', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('slider', { name: 'Display brightness', exact: true })).toHaveValue('66')
    await expect.poll(() => surface.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe(lightBackground)
  })

  test('menu arrow keys launch an app and Escape restores the menu trigger', async ({ page }) => {
    await openDesktop(page)
    const file = page.getByRole('navigation', { name: 'Desktop menu' }).getByRole('button', { name: 'File', exact: true })
    await file.focus()
    await file.press('ArrowDown')
    const menu = page.getByRole('menu', { name: 'File', exact: true })
    await expect(menu.getByRole('menuitem', { name: 'Open Projects', exact: true })).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(menu.getByRole('menuitem', { name: 'New Terminal', exact: true })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog', { name: 'Terminal', exact: true })).toBeVisible()
    await expect(menu).toHaveCount(0)
    await file.focus()
    await file.press('ArrowUp')
    await expect(menu.getByRole('menuitem', { name: 'Close window', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(menu).toHaveCount(0)
    await expect(file).toBeFocused()
  })

  test('Terminal completes commands and traverses command history', async ({ page }) => {
    await openDesktop(page)
    const terminal = await openApp(page, 'Terminal')
    const command = terminal.getByRole('textbox', { name: 'Terminal command' })
    await command.fill('who')
    await command.press('Tab')
    await expect(command).toHaveValue('whoami')
    await expect(command).toBeFocused()
    await command.press('Enter')
    await command.fill('help')
    await command.press('Enter')
    await command.press('ArrowUp')
    await expect(command).toHaveValue('help')
    await command.press('ArrowUp')
    await expect(command).toHaveValue('whoami')
    await command.press('ArrowDown')
    await expect(command).toHaveValue('help')
    await command.press('ArrowDown')
    await expect(command).toHaveValue('')
    await command.press('Control+l')
    await expect(terminal.getByRole('log', { name: 'Terminal output' })).toBeEmpty()
  })
})

test.describe('studio: Spotlight', () => {
  test('the search shortcut closes Spotlight and restores the original launcher focus', async ({ page }) => {
    await openDesktop(page)
    const launcher = dock(page).getByRole('button', { name: 'Open Contact', exact: true })
    for (const shortcut of ['Meta+k', 'Control+k']) {
      await launcher.focus()
      await page.keyboard.press(shortcut)
      const spotlight = page.getByRole('dialog', { name: 'Search the workspace', exact: true })
      await expect(spotlight.getByRole('textbox', { name: 'Search projects and apps', exact: true })).toBeFocused()
      await page.keyboard.press(shortcut)
      await expect(spotlight).toHaveCount(0)
      await expect(launcher).toBeFocused()
    }
  })

  test('Spotlight arrow navigation cannot make a tab-focused result disagree with Enter', async ({ page }) => {
    await openDesktop(page)
    await page.keyboard.press('Meta+k')
    const spotlight = page.getByRole('dialog', { name: 'Search the workspace', exact: true })
    const input = spotlight.getByRole('textbox', { name: 'Search projects and apps', exact: true })
    const start = spotlight.getByRole('button').filter({ has: page.getByText('Start here', { exact: true }) })
    const about = spotlight.getByRole('button').filter({ has: page.getByText('About Hari', { exact: true }) })
    await input.press('ArrowDown')
    await expect(about).toHaveClass(/is-selected/)
    await input.press('Tab')
    await expect(spotlight.getByRole('button', { name: 'Close search', exact: true })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(start).toBeFocused()
    await expect(start).toHaveClass(/is-selected/)
    await start.press('ArrowDown')
    await expect(start).toBeFocused()
    await expect(start).toHaveClass(/is-selected/)
    await expect(about).not.toHaveClass(/is-selected/)
    await start.press('Enter')
    await expect(spotlight).toHaveCount(0)
    const window = page.getByRole('dialog', { name: 'Start here', exact: true })
    await expect(window).toBeVisible()
    await expect(window.getByRole('button', { name: 'Start here', exact: true })).toBeFocused()
    await expect(page.getByRole('dialog', { name: 'Projects', exact: true })).toHaveCount(0)
  })

  for (const shortcut of ['Meta+k', 'Control+k']) {
    test(`${shortcut} searches projects and opens the selected result with the keyboard`, async ({ page }) => {
      await openDesktop(page)
      await page.keyboard.press(shortcut)
      const spotlight = page.getByRole('dialog', { name: 'Search the workspace', exact: true })
      const search = spotlight.getByRole('textbox', { name: 'Search projects and apps', exact: true })
      await expect(search).toBeFocused()
      await search.fill('PulsePoll')
      await expect(spotlight.getByRole('button', { name: /PulsePoll/ })).toBeVisible()
      await search.press('Enter')
      await expect(spotlight).not.toBeVisible()
      const project = page.getByRole('dialog', { name: 'PulsePoll — live polling that recovers', exact: true })
      await expect(project).toBeVisible()
      await expect(project.getByRole('button', { name: 'PulsePoll — live polling that recovers', exact: true })).toBeFocused()
    })
  }

  test('search traps Tab and Escape returns focus to the visible search button', async ({ page }) => {
    await openDesktop(page)
    const trigger = page.getByRole('button', { name: 'Search workspace', exact: true })
    await trigger.click()
    const spotlight = page.getByRole('dialog', { name: 'Search the workspace', exact: true })
    const search = spotlight.getByRole('textbox', { name: 'Search projects and apps', exact: true })
    await expect(search).toBeFocused()
    await search.press('Shift+Tab')
    await expect(spotlight.getByRole('button').last()).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(search).toBeFocused()
    await search.fill('no-such-project-or-app')
    await expect(spotlight.getByText(/No results/)).toBeVisible()
    await search.press('Escape')
    await expect(spotlight).toHaveCount(0)
    await expect(trigger).toBeFocused()
  })
})

test.describe('studio: personal desktop and Field notes', () => {
  test('a clean desktop shows the supplied wallpaper and compact, useful dock', async ({ page }) => {
    await openDesktop(page)
    const desktop = page.locator('.mac-desktop')
    await expect(desktop).toHaveAttribute('data-wallpaper', 'graphite')
    await expect(page.locator('.mac-wallpaper')).toHaveCSS('background-image', /\/wallpapers\/graphite\.jpg/)
    const appNames = await dock(page).getByRole('button', { name: /^Open / }).evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')))
    expect(appNames).toEqual(['Open Start here', 'Open Projects', 'Open Contact', 'Open Terminal', 'Open Field notes', 'Open Settings'])
    // Measure the icon, not the hover magnification or the larger touch target.
    const iconWidths = await dock(page).locator('.app-icon').evaluateAll(icons => icons.map(icon => parseFloat(getComputedStyle(icon).width)))
    expect(iconWidths.length).toBeGreaterThan(0)
    expect(Math.max(...iconWidths)).toBeLessThanOrEqual(42)
    const desktopWidths = await page.locator('.desktop-files .app-icon').evaluateAll(icons => icons.map(icon => parseFloat(getComputedStyle(icon).width)))
    expect(desktopWidths.length).toBeGreaterThan(0)
    expect(Math.max(...desktopWidths)).toBeLessThanOrEqual(44)
  })

  test('Settings changes wallpaper, appearance, dock size and transparency across reloads', async ({ page }) => {
    await openDesktop(page)
    let settings = await openApp(page, 'Settings')
    const wallpaper = page.locator('.mac-wallpaper')
    const graphite = await wallpaper.evaluate(element => getComputedStyle(element).backgroundImage)
    await expect(settings.getByRole('button', { name: 'Graphite wallpaper', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await settings.getByRole('button', { name: 'Aurora wallpaper', exact: true }).click()
    await expect.poll(() => wallpaper.evaluate(element => getComputedStyle(element).backgroundImage)).not.toBe(graphite)
    await settings.getByRole('button', { name: 'Dark', exact: true }).click()
    const size = settings.getByRole('slider', { name: /Dock size/ })
    await size.press('Home')
    await size.press('ArrowRight')
    await size.press('ArrowRight')
    await size.press('ArrowRight')
    await expect(size).toHaveValue('48')
    await settings.getByRole('switch', { name: /Reduce transparency/ }).check()
    await expect(page.locator('.mac-desktop')).toHaveAttribute('data-reduced-transparency', 'true')
    await page.reload({ waitUntil: 'networkidle' })
    await expect(page.getByRole('dialog', { name: 'Start here', exact: true })).toBeVisible()
    settings = await openApp(page, 'Settings')
    await expect(settings.getByRole('button', { name: 'Aurora wallpaper', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(settings.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(settings.getByRole('slider', { name: /Dock size/ })).toHaveValue('48')
    await expect(settings.getByRole('switch', { name: /Reduce transparency/ })).toBeChecked()
    await expect(page.locator('.mac-desktop')).toHaveClass(/mac-night/)
    await expect.poll(() => dock(page).locator('.app-icon').first().evaluate(element => parseFloat(getComputedStyle(element).width))).toBe(48)
    await settings.getByRole('button', { name: 'Graphite wallpaper', exact: true }).click()
    await expect(wallpaper).toHaveCSS('background-image', /\/wallpapers\/graphite\.jpg/)
  })

  test('malformed saved preferences do not strand the desktop', async ({ page }) => {
    const errors = collectErrors(page)
    await page.addInitScript(() => localStorage.setItem('hari-studio-preferences:v1', '{not valid JSON'))
    await openDesktop(page)
    const settings = await openApp(page, 'Settings')
    await expect(settings.getByRole('button', { name: 'Graphite wallpaper', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(settings.getByRole('button', { name: 'Light', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(settings.getByRole('slider', { name: /Dock size/ })).toHaveValue('40')
    expect(errors.page).toEqual([])
  })

  test('Settings still works for this visit when browser storage is denied', async ({ page }) => {
    const errors = collectErrors(page)
    await page.addInitScript(() => {
      const denied = () => { throw new DOMException('Storage denied by browser policy', 'SecurityError') }
      Storage.prototype.getItem = denied
      Storage.prototype.setItem = denied
    })
    await openDesktop(page)
    const settings = await openApp(page, 'Settings')
    await expect(settings.getByRole('status').filter({ hasText: 'Browser storage is unavailable' })).toBeVisible()
    await settings.getByRole('button', { name: 'Midnight wallpaper', exact: true }).click()
    await expect(settings.getByRole('button', { name: 'Midnight wallpaper', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.mac-desktop')).toHaveAttribute('data-wallpaper', 'midnight')
    expect(errors.page).toEqual([])
  })

  test('the removed Arcade cannot be reached through the dock, menus, Spotlight or Terminal', async ({ page }) => {
    await openDesktop(page)
    await expect(page.getByRole('button', { name: /arcade|2048/i })).toHaveCount(0)
    const file = page.getByRole('navigation', { name: 'Desktop menu' }).getByRole('button', { name: 'File', exact: true })
    await file.click()
    await expect(page.getByRole('menuitem', { name: /arcade|2048/i })).toHaveCount(0)
    await page.getByRole('menuitem', { name: 'Open Field notes', exact: true }).click()
    const notes = page.getByRole('dialog', { name: 'Field notes', exact: true })
    await expect(notes).toBeVisible()
    await notes.getByRole('button', { name: 'Close Field notes', exact: true }).click()
    await page.keyboard.press('Meta+k')
    const spotlight = page.getByRole('dialog', { name: 'Search the workspace', exact: true })
    const search = spotlight.getByRole('textbox', { name: 'Search projects and apps', exact: true })
    await search.fill('arcade')
    await expect(spotlight.getByText(/No results/)).toBeVisible()
    await search.press('Escape')
    const terminal = await openApp(page, 'Terminal')
    const command = terminal.getByRole('textbox', { name: 'Terminal command' })
    await command.fill('open arcade')
    await command.press('Enter')
    await expect(terminal.getByRole('log', { name: 'Terminal output' })).toContainText('No app named “arcade”. Type ls to see the apps.')
    await expect(page.getByRole('dialog', { name: 'Arcade', exact: true })).toHaveCount(0)
    await expect(page.getByRole('grid', { name: '2048 game board', exact: true })).toHaveCount(0)
  })

  test('Settings and Field notes expose no WCAG A/AA violations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openDesktop(page)
    for (const app of ['Settings', 'Field notes']) {
      const window = await openApp(page, app)
      const scan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
      expect(summarizeAxe(scan.violations), app).toEqual([])
      await window.getByRole('button', { name: `Close ${app}`, exact: true }).click()
    }
  })

  test('Field notes keeps selected rows and empty search readable in dark appearance', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openDesktop(page)
    const settings = await openApp(page, 'Settings')
    await settings.getByRole('button', { name: 'Dark', exact: true }).click()
    await settings.getByRole('button', { name: 'Close Settings', exact: true }).click()
    const notes = await openApp(page, 'Field notes')
    const selected = notes.getByRole('navigation', { name: 'Engineering notes', exact: true })
      .getByRole('button').first()
    await expect(selected).toHaveAttribute('aria-current', 'true')
    const selectedScan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(selectedScan.violations), 'Dark selected note').toEqual([])
    await notes.getByRole('textbox', { name: 'Search field notes', exact: true }).fill('no-matching-note')
    await expect(notes.getByText(/No notes match/)).toBeVisible()
    const emptyScan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(emptyScan.violations), 'Dark empty search').toEqual([])
  })

  test('Field notes stays lazy and each engineering note links back to its actual project evidence', async ({ page }) => {
    const requested: string[] = []
    const notesChunks = studioAppChunks('FieldNotesApp')
    expect(notesChunks.length).toBeGreaterThan(0)
    expect(studioAppChunks('ArcadeApp')).toEqual([])
    page.on('request', request => requested.push(request.url()))
    const errors = collectErrors(page)
    await openDesktop(page)
    expect(requested.filter(url => notesChunks.some(chunk => url.includes(chunk)))).toEqual([])
    const notes = await openApp(page, 'Field notes')
    expect(requested.some(url => notesChunks.some(chunk => url.includes(chunk)))).toBe(true)
    const index = notes.getByRole('navigation', { name: 'Engineering notes', exact: true })
    await expect(index.getByRole('button')).toHaveCount(6)
    const evidence = [
      ['A live vote needs a durable home.', '/work/pulsepoll'],
      ['Approval is a record, not a button.', '/work/contentops-n8n'],
      ['An attractive claim still needs a source.', '/work/leadscout'],
      ['The fallback is part of the product.', '/work/retailiq'],
      ['Sometimes the right answer is “not enough”.', '/work/talentgraph-ai'],
      ['Give the agent less to see.', '/work/aura-agentic-preprocessor'],
    ] as const
    for (const [title, href] of evidence) {
      const selector = index.getByRole('button').filter({ hasText: title })
      await selector.focus()
      await selector.press('Enter')
      const article = notes.getByRole('article', { name: 'Engineering note', exact: true })
      await expect(selector).toHaveAttribute('aria-current', 'true')
      await expect(article.getByRole('heading', { name: title, exact: true })).toBeFocused()
      await expect(article.getByRole('link', { name: 'Read full case study', exact: true })).toHaveAttribute('href', href)
      await expect(article.getByRole('complementary', { name: 'Scope of this note', exact: true })).toBeVisible()
      expect((await page.request.get(href)).status(), href).toBe(200)
    }
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('Field notes search handles no results and preserves a minimized reading session', async ({ page }) => {
    await openDesktop(page)
    const notes = await openApp(page, 'Field notes')
    const search = notes.getByRole('textbox', { name: 'Search field notes', exact: true })
    const index = notes.getByRole('navigation', { name: 'Engineering notes', exact: true })
    await search.fill('a-note-that-does-not-exist')
    // The conditional clear button must not become part of the input's name.
    await expect(search).toHaveAccessibleName('Search field notes')
    await expect(notes.getByRole('status')).toHaveText('0 notes found')
    await expect(notes.getByText(/No notes match/)).toBeVisible()
    await expect(notes.getByRole('article', { name: 'Engineering note', exact: true })).toHaveCount(0)
    await notes.getByRole('button', { name: 'Show all notes', exact: true }).click()
    await expect(search).toBeFocused()
    await expect(search).toHaveValue('')
    await search.fill('Grounded AI')
    await expect(notes.getByRole('status')).toHaveText('1 note found')
    await expect(index.getByRole('button')).toHaveCount(1)
    await index.getByRole('button').click()
    const article = notes.getByRole('article', { name: 'Engineering note', exact: true })
    await expect(article.getByRole('heading', { name: 'An attractive claim still needs a source.', exact: true })).toBeFocused()
    await notes.getByRole('button', { name: 'Minimize Field notes', exact: true }).click()
    await expect(notes).not.toBeVisible()
    await expect(dock(page).getByRole('button', { name: 'Open Field notes', exact: true })).toBeFocused()
    await openApp(page, 'Field notes')
    await expect(search).toHaveValue('Grounded AI')
    await expect(article.getByRole('heading', { name: 'An attractive claim still needs a source.', exact: true })).toBeVisible()
    await notes.getByRole('button', { name: 'Clear note search', exact: true }).click()
    await expect(search).toBeFocused()
    await expect(index.getByRole('button')).toHaveCount(6)
  })

  test('Spotlight and Terminal open Field notes and its project action opens the correct case study', async ({ page }) => {
    await openDesktop(page)
    await page.keyboard.press('Control+k')
    const spotlight = page.getByRole('dialog', { name: 'Search the workspace', exact: true })
    const search = spotlight.getByRole('textbox', { name: 'Search projects and apps', exact: true })
    await search.fill('field notes')
    await expect(spotlight.getByRole('button', { name: /Field notes/ })).toHaveCount(1)
    await search.press('Enter')
    let notes = page.getByRole('dialog', { name: 'Field notes', exact: true })
    await expect(notes).toBeVisible()
    await notes.getByRole('button', { name: 'Close Field notes', exact: true }).click()
    const terminal = await openApp(page, 'Terminal')
    const command = terminal.getByRole('textbox', { name: 'Terminal command' })
    await command.fill('open notes')
    await command.press('Enter')
    notes = page.getByRole('dialog', { name: 'Field notes', exact: true })
    await expect(notes).toBeVisible()
    const index = notes.getByRole('navigation', { name: 'Engineering notes', exact: true })
    await index.getByRole('button').filter({ hasText: 'Approval is a record, not a button.' }).click()
    await notes.getByRole('button', { name: 'Open ContentOps project', exact: true }).click()
    const project = page.getByRole('dialog', { name: /^ContentOps/ })
    await expect(project).toBeVisible()
    await expect(project.getByRole('link', { name: 'Full case study', exact: true })).toHaveAttribute('href', '/work/contentops-n8n')
    await project.getByRole('button', { name: /^Close ContentOps/ }).click()
    await expect(notes).toBeVisible()
  })
})

test.describe('studio: phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('desktop apps and project details fit the screen without horizontal scrolling', async ({ page }, testInfo) => {
    await openDesktop(page)
    await expectWithinViewport(page, dock(page))
    const projects = await openApp(page, 'Projects')
    await expectWithinViewport(page, projects)
    await projects.getByRole('textbox', { name: 'Search projects', exact: true }).fill('PulsePoll')
    await projects.getByRole('button').filter({ has: page.getByRole('heading', { name: 'PulsePoll', exact: true }) }).click()
    const detail = page.getByRole('dialog', { name: 'PulsePoll — live polling that recovers', exact: true })
    await expect(detail).toBeVisible()
    await expectWithinViewport(page, detail)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expect(dock(page).getByRole('button', { name: 'Open Contact', exact: true })).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('studio-phone-project.png') })
  })

  test('compact Settings and Field notes stay operable on a 320px phone', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await openDesktop(page)
    await expectWithinViewport(page, dock(page))
    const dockTargets = await dock(page).getByRole('button').evaluateAll(buttons => buttons.map(button => {
      const rect = button.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    }))
    expect(dockTargets.every(target => target.width >= 36 && target.height >= 36)).toBe(true)
    const settings = await openApp(page, 'Settings')
    await expectWithinViewport(page, settings)
    await settings.getByRole('button', { name: 'Midnight wallpaper', exact: true }).click()
    await expect(settings.getByRole('button', { name: 'Midnight wallpaper', exact: true })).toHaveAttribute('aria-pressed', 'true')
    const notes = await openApp(page, 'Field notes')
    await expectWithinViewport(page, notes)
    const search = notes.getByRole('textbox', { name: 'Search field notes', exact: true })
    await expectWithinViewport(page, search)
    const index = notes.getByRole('navigation', { name: 'Engineering notes', exact: true })
    const first = index.getByRole('button').first()
    await first.click()
    const article = notes.getByRole('article', { name: 'Engineering note', exact: true })
    await expect(article).toBeVisible()
    await expect(article.getByRole('heading', { level: 3 })).toBeFocused()
    await notes.getByRole('button', { name: 'All field notes', exact: true }).click()
    await expect(index).toBeVisible()
    await expect(first).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
})

test.describe('studio: accessible entry without 3D', () => {
  for (const fallback of ['reduced motion', 'no WebGL'] as const) {
    test(`${fallback} reaches all projects without downloading any model`, async ({ page }) => {
      if (fallback === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' })
      else await disableWebGL2(page)
      const requested: string[] = []
      page.on('request', request => requested.push(request.url()))
      const errors = collectErrors(page)
      await page.goto('/workspace', { waitUntil: 'networkidle' })
      await expect(page.getByRole('button', { name: 'Enter my workspace', exact: true })).toBeVisible()
      await expect(page.getByRole('link', { name: /Selected work/ })).toHaveAttribute('href', '/work')
      await page.getByRole('button', { name: 'Enter my workspace', exact: true }).click()
      await expect(dock(page)).toBeVisible()
      const projects = await openApp(page, 'Projects')
      await expect(projects.getByRole('heading', { name: 'PulsePoll', exact: true })).toBeVisible()
      // Give any accidentally scheduled scene work time to run before asserting
      // that the fallback stayed entirely free of GPU resources.
      await page.waitForTimeout(1200)
      await expect(page.locator('canvas')).toHaveCount(0)
      expect(modelRequests(requested)).toEqual([])
      expect(requested.filter(url => decodeURIComponent(url).includes('/images/hari.webp'))).toEqual([])
      expect(errors.page).toEqual([])
      expect(errors.failedRequests).toEqual([])
    })
  }

  test('the desktop and open Spotlight have no WCAG A/AA violations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openDesktop(page)
    await openApp(page, 'About Hari')
    const desktop = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(desktop.violations)).toEqual([])
    await page.getByRole('button', { name: 'Search workspace', exact: true }).click()
    await expect(page.getByRole('textbox', { name: 'Search projects and apps', exact: true })).toBeFocused()
    const spotlight = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(spotlight.violations)).toEqual([])
  })
})

test.describe('studio: desk discoveries', () => {
  test('the reduced-motion desk guide is keyboard-operable, optional and dismisses back to its opener', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const requested: string[] = []
    page.on('request', request => requested.push(request.url()))
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const trigger = page.getByRole('button', { name: 'Explore the desk', exact: true })
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.focus()
    await trigger.press('Enter')
    const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
    await expect(guide).toBeVisible()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const macbookScan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(macbookScan.violations), 'The MacBook guide panel').toEqual([])
    const stops = guide.getByRole('navigation', { name: 'Desk discoveries', exact: true })
    await expect(stops.getByRole('button')).toHaveCount(4)
    await expect(stops.getByRole('button', { name: 'The MacBook', exact: true })).toHaveAttribute('aria-pressed', 'true')
    const journal = stops.getByRole('button', { name: 'Field journal', exact: true })
    await journal.focus()
    await journal.press('Enter')
    await expect(journal).toHaveAttribute('aria-pressed', 'true')
    await expect(guide.getByRole('heading', { name: 'The decisions behind the demos.', exact: true })).toBeVisible()
    const journalScan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(journalScan.violations), 'Field journal guide panel').toEqual([])
    const work = stops.getByRole('button', { name: 'Selected work', exact: true })
    await work.focus()
    await work.press('Enter')
    await expect(guide.getByRole('link', { name: /PulsePoll/ })).toHaveAttribute('href', '/work/pulsepoll')
    await expect(guide.getByRole('link', { name: /RetailIQ/ })).toHaveAttribute('href', '/work/retailiq')
    const scan = await new AxeBuilder({ page }).withTags(WCAG_AA).analyze()
    expect(summarizeAxe(scan.violations), 'Selected work guide panel').toEqual([])
    await work.press('Escape')
    await expect(guide).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
  })

  test('the desk journal opens real Field notes when WebGL is unavailable', async ({ page }) => {
    await disableWebGL2(page)
    const requested: string[] = []
    page.on('request', request => requested.push(request.url()))
    const errors = collectErrors(page)
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Explore the desk', exact: true }).click()
    const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
    await guide.getByRole('button', { name: 'Field journal', exact: true }).click()
    await guide.getByRole('button', { name: 'Read field notes', exact: true }).click()
    const notes = page.getByRole('dialog', { name: 'Field notes', exact: true })
    await expect(notes).toBeVisible()
    await expect(notes.getByRole('navigation', { name: 'Engineering notes', exact: true }).getByRole('button')).toHaveCount(6)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(modelRequests(requested)).toEqual([])
    expect(errors.page).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('the desk guide fits a small reduced-motion phone and opens selected work without animation', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/workspace', { waitUntil: 'networkidle' })
    const trigger = page.getByRole('button', { name: 'Explore the desk', exact: true })
    await trigger.click()
    const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
    await expectWithinViewport(page, guide)
    await guide.getByRole('button', { name: 'Selected work', exact: true }).click()
    await expectWithinViewport(page, guide)
    await guide.getByRole('button', { name: 'Close desk guide', exact: true }).click()
    await expect(guide).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await trigger.click()
    await guide.getByRole('button', { name: 'Selected work', exact: true }).click()
    await guide.getByRole('button', { name: 'Browse all projects', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Projects', exact: true })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
})
