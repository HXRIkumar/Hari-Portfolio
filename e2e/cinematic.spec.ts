import { test, expect, type Page } from '@playwright/test'
import { collectErrors } from './helpers'
import { armCameraProbe, installCameraProbe, readCameraProbe, roomRadius } from './camera-probe'

/** Real WebGL journey: office → camera/lid animation → interactive DOM desktop.
 * Entry is deliberate (Enter/click); wait for readiness and the actual handoff.
 * Keep GPU work serial; app tests run independently without loading this scene. */
test.describe.configure({ mode: 'serial', timeout: 120_000 })

// These drive the real WebGL office and compare rendered pixels. GitHub-hosted
// runners have no GPU, and software WebGL (SwiftShader) stalls canvas captures for
// minutes, so CI skips this file; run it locally with a GPU: npm run test:e2e.
test.skip(!!process.env.CI, 'needs a GPU: canvas captures stall under software WebGL on hosted runners')

/** Evidence screenshots for the report. Software WebGL on hosted CI runners can
 * stall a capture for minutes; the assertions around it carry the test, so a
 * stalled capture is skipped instead of failing the run. */
async function evidence(page: Page, path: string) {
  await page.screenshot({ path, timeout: 15_000 }).catch(() => undefined)
}

async function readyRoom(page: Page, path = '/workspace') {
  await page.goto(path, { waitUntil: 'networkidle' })
  // WebGL is intent-loaded so the still image paints without GPU work.
  await page.getByRole('button', { name: 'Enter my workspace', exact: true }).hover()
  await expect(page.locator('.studio')).toHaveAttribute('data-ready', 'true', { timeout: 45_000 })
  await expect(page.locator('canvas')).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'Enter my workspace', exact: true })).toBeVisible()
}

async function enterRoom(page: Page) {
  await page.getByRole('button', { name: 'Enter my workspace', exact: true }).click()
  await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'desktop', { timeout: 30_000 })
  await expect(page.getByRole('navigation', { name: 'Application dock' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: 'Start here', exact: true })).toBeVisible()
  // The skip/failure path also exposes a desktop. This control proves that the
  // animated path finished with the DOM fitted inside the laptop screen.
  await expect(page.getByRole('button', { name: 'Expand desktop', exact: true })).toBeVisible()
}

async function countDrawCalls(page: Page) {
  await page.addInitScript(() => {
    const tracked = window as Window & { __studioTestDraws?: number }
    tracked.__studioTestDraws = 0
    for (const constructor of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const prototype = constructor.prototype as unknown as Record<string, unknown>
      for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
        if (!Object.prototype.hasOwnProperty.call(prototype, name)) continue
        const original = prototype[name]
        if (typeof original !== 'function') continue
        prototype[name] = function (this: unknown, ...args: unknown[]) {
          tracked.__studioTestDraws = (tracked.__studioTestDraws ?? 0) + 1
          return Reflect.apply(original, this, args)
        }
      }
    }
  })
}

async function draws(page: Page) {
  return page.evaluate(() => (window as Window & { __studioTestDraws?: number }).__studioTestDraws ?? 0)
}

async function expectRenderingSettled(page: Page) {
  await expect.poll(async () => {
    const before = await draws(page)
    await page.waitForTimeout(400)
    return (await draws(page)) - before
  }, { timeout: 15_000, message: 'Paused or settled desktop must stop requesting WebGL draws' }).toBe(0)
  const settled = await draws(page)
  await page.waitForTimeout(500)
  expect(await draws(page)).toBe(settled)
}

test.describe('office cinematic', () => {
  test('the entry owns the room and the unopened desktop cannot take focus', async ({ page }) => {
    await readyRoom(page)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Hari K')
    await expect(page.getByLabel('Current time in India', { exact: true })).toBeVisible()
    await expect(page.locator('.studio-display')).toHaveAttribute('inert', '')
    await expect(page.getByRole('navigation', { name: 'Application dock' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Selected work/ })).toHaveAttribute('href', '/work')
  })

  test('room and MacBook hand over to a properly projected interactive screen', async ({ page }, testInfo) => {
    const errors = collectErrors(page)
    const requested: string[] = []
    page.on('request', request => requested.push(request.url()))
    await readyRoom(page)
    expect(requested.some(url => url.includes('/models/studio/hari-office-v6.glb'))).toBe(true)
    expect(requested.some(url => url.includes('/models/macbook-opt.glb'))).toBe(true)
    await evidence(page, testInfo.outputPath('office-room.png'))
    await enterRoom(page)
    const display = page.locator('.studio-display')
    await expect(display).not.toHaveAttribute('inert', /.*/)
    await expect(page.locator('.studio-intro')).toHaveAttribute('inert', '')
    const screen = await display.boundingBox()
    expect(screen).not.toBeNull()
    expect(screen!.width).toBeGreaterThan(600)
    expect(screen!.height).toBeGreaterThan(350)
    expect(screen!.width).toBeLessThan(1440)
    expect(screen!.x).toBeGreaterThan(0)
    expect(screen!.y).toBeGreaterThan(0)
    expect(Math.abs(screen!.width / screen!.height - 1512 / 982)).toBeLessThan(0.03)
    const glass = await display.evaluate(element => ({
      x: Number(element.dataset.glassX), y: Number(element.dataset.glassY),
      width: Number(element.dataset.glassWidth), height: Number(element.dataset.glassHeight),
    }))
    expect(glass.width).toBeGreaterThan(screen!.width)
    expect(glass.height).toBeGreaterThan(screen!.height)
    expect(screen!.width / glass.width).toBeGreaterThanOrEqual(0.975)
    expect(screen!.height / glass.height).toBeGreaterThanOrEqual(0.965)
    expect(Math.abs(screen!.x + screen!.width / 2 - glass.x - glass.width / 2)).toBeLessThan(2)
    expect(Math.abs(screen!.y + screen!.height / 2 - glass.y - glass.height / 2)).toBeLessThan(2)
    await expect(page.getByRole('navigation', { name: 'Application dock' })).toBeVisible()
    await evidence(page, testInfo.outputPath('macbook-desktop.png'))
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
    expect(errors.failedRequests).toEqual([])
  })

  test('expand, fit, return and re-enter preserve a reachable room and desktop', async ({ page }) => {
    await readyRoom(page, '/workspace')
    await enterRoom(page)
    const display = page.locator('.studio-display')
    const fitted = await display.boundingBox()
    await page.getByRole('button', { name: 'Expand desktop', exact: true }).click()
    await expect.poll(async () => (await display.boundingBox())?.width ?? 0).toBeGreaterThan(fitted?.width ?? 0)
    await page.getByRole('button', { name: 'Return desktop to the MacBook', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Back to the room', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Back to the room', exact: true }).click()
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    await expect(display).toHaveAttribute('inert', '')
    await expect(page.getByRole('button', { name: 'Enter my workspace', exact: true })).toBeFocused()
    await enterRoom(page)
    await expect(page.getByRole('navigation', { name: 'Application dock' })).toBeVisible()
  })

  test('Open desktop releases an already prewarmed room and offers no inactive screen fit', async ({ page }) => {
    await readyRoom(page)
    await page.getByRole('button', { name: 'Open desktop', exact: true }).click()
    await expect(page.getByRole('navigation', { name: 'Application dock' })).toBeVisible()
    await expect(page.getByRole('dialog', { name: 'Start here', exact: true })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Return desktop to the MacBook', exact: true })).toHaveCount(0)
    await page.getByRole('navigation', { name: 'Desktop menu' }).getByRole('button', { name: 'View', exact: true }).click()
    await expect(page.getByRole('menuitem', { name: 'Fit to MacBook', exact: true })).toHaveCount(0)
    await expect(page.getByRole('menuitem', { name: 'Show desktop', exact: true })).toBeVisible()
  })

  test('automatic camera animates after intent and Pause stops ambient GPU work', async ({ page }) => {
    await countDrawCalls(page)
    await readyRoom(page)
    await expect(page.getByRole('button', { name: 'Automatic camera', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.studio')).toHaveAttribute('data-camera-mode', 'automatic')
    const active = await draws(page)
    await expect.poll(() => draws(page)).toBeGreaterThan(active)
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Resume motion', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('.studio')).toHaveAttribute('data-motion-paused', 'true')
    await expectRenderingSettled(page)
    await page.getByRole('button', { name: 'Resume motion', exact: true }).click()
    const resumed = await draws(page)
    await expect.poll(() => draws(page)).toBeGreaterThan(resumed)
    await enterRoom(page)
    await expectRenderingSettled(page)
  })

  test('manual camera is keyboard-operable and changes the room without opening the desktop', async ({ page }, testInfo) => {
    await countDrawCalls(page)
    await readyRoom(page)
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click()
    await page.getByRole('button', { name: 'Explore — manual camera', exact: true }).click()
    await expect(page.locator('.studio')).toHaveAttribute('data-camera-mode', 'manual')
    const room = page.getByRole('group', { name: 'Office preview', exact: true })
    await room.focus()
    await expect(room).toBeFocused()
    await expectRenderingSettled(page)
    const before = await page.locator('canvas').screenshot()
    const settledDraws = await draws(page)
    await room.press('ArrowRight')
    await expect.poll(() => draws(page)).toBeGreaterThan(settledDraws)
    await expectRenderingSettled(page)
    const moved = await page.locator('canvas').screenshot({ path: testInfo.outputPath('manual-camera-keyboard.png') })
    expect(moved.equals(before), 'The rendered camera must move, not merely toggle an aria attribute').toBe(false)
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    const canvasBounds = await page.locator('canvas').boundingBox()
    expect(canvasBounds).not.toBeNull()
    const dragStart = { x: canvasBounds!.x + canvasBounds!.width * 0.2, y: canvasBounds!.y + canvasBounds!.height * 0.55 }
    await page.mouse.move(dragStart.x, dragStart.y)
    await expectRenderingSettled(page)
    const beforeDrag = await page.locator('canvas').screenshot()
    await page.mouse.down()
    await page.mouse.move(dragStart.x + 90, dragStart.y + 25, { steps: 8 })
    await page.mouse.up()
    // Return the pointer to the same place, eliminating pointer-only parallax
    // as an explanation for the observed change after the drag.
    await page.mouse.move(dragStart.x, dragStart.y)
    await expectRenderingSettled(page)
    const dragged = await page.locator('canvas').screenshot({ path: testInfo.outputPath('manual-camera-drag.png') })
    expect(dragged.equals(beforeDrag)).toBe(false)
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    await room.focus()
    await room.press('Home')
    await expectRenderingSettled(page)
    const reset = await page.locator('canvas').screenshot()
    expect(reset.equals(dragged)).toBe(false)
  })

  test('hovering the MacBook gently zooms a paused room without forcing entry', async ({ page }, testInfo) => {
    // This interaction point is calibrated against the known1440×1000 room
    // composition, then normalized to actual canvas bounds. Screenshots make a
    // missed hitbox an inspectable failure if the composition later changes.
    await page.setViewportSize({ width: 1440, height: 1000 })
    await countDrawCalls(page)
    await readyRoom(page)
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click()
    await page.mouse.move(10, 10)
    await expectRenderingSettled(page)
    const canvas = page.locator('canvas')
    const initial = await canvas.screenshot({ path: testInfo.outputPath('hover-before.png') })
    const bounds = await canvas.boundingBox()
    expect(bounds).not.toBeNull()
    await page.mouse.move(bounds!.x + bounds!.width * 0.514, bounds!.y + bounds!.height * 0.435)
    await expectRenderingSettled(page)
    const hovered = await canvas.screenshot({ path: testInfo.outputPath('hover-zoom.png') })
    expect(hovered.equals(initial), 'The laptop hitbox must visibly change the paused camera').toBe(false)
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
    await expect(page.locator('.studio-display')).toHaveAttribute('inert', '')
    await page.mouse.move(10, 10)
    await expectRenderingSettled(page)
    const restored = await canvas.screenshot({ path: testInfo.outputPath('hover-restored.png') })
    expect(restored.equals(hovered)).toBe(false)
  })

  test('clicking an already hovered MacBook enters from its current camera pose without pulling back', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await countDrawCalls(page)
    await installCameraProbe(page)
    await readyRoom(page)
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click()
    await page.mouse.move(10, 10)
    await expectRenderingSettled(page)
    await armCameraProbe(page)
    const canvas = page.locator('canvas')
    const bounds = await canvas.boundingBox()
    expect(bounds).not.toBeNull()
    const point = { x: bounds!.x + bounds!.width * 0.514, y: bounds!.y + bounds!.height * 0.435 }
    await page.mouse.move(point.x, point.y)
    await expectRenderingSettled(page)
    const hovered = await readCameraProbe(page)
    expect(hovered.length, 'The actual laptop hover must change the camera').toBeGreaterThan(2)
    const first = hovered.find(sample => sample.phase === 'office')!
    const before = hovered.filter(sample => sample.phase === 'office').at(-1)!
    expect(roomRadius(before)).toBeLessThan(roomRadius(first) * 0.8)
    await evidence(page, testInfo.outputPath('hover-before-entry.png'))
    // Click the rendered laptop itself: moving to the entry button first would
    // cancel hover and fail to exercise the regression's actual user path.
    await page.mouse.click(point.x, point.y)
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'desktop', { timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Expand desktop', exact: true })).toBeVisible()
    const samples = await readCameraProbe(page)
    const entering = samples.filter(sample => sample.phase === 'entering')
    expect(entering.length).toBeGreaterThan(2)
    const maxRadius = Math.max(...entering.map(roomRadius))
    const report = { beforeRadius: roomRadius(before), maxEntryRadius: maxRadius, samples }
    await testInfo.attach('hover-entry-camera.json', { body: JSON.stringify(report, null, 2), contentType: 'application/json' })
    // Float32 matrix precision and timing can introduce tiny variation. The
    // former regression increased radius by ~55%; a 1% tolerance cannot hide it.
    expect(maxRadius).toBeLessThanOrEqual(roomRadius(before) * 1.01)
    expect(roomRadius(entering.at(-1)!)).toBeLessThan(roomRadius(before) * 0.6)
  })

  test('desk discoveries frame real scene objects, stop drawing when settled, and return to the room', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await countDrawCalls(page)
    await installCameraProbe(page)
    await readyRoom(page)
    await armCameraProbe(page)
    await page.getByRole('button', { name: 'Pause motion', exact: true }).click()
    await page.mouse.move(10, 10)
    await expectRenderingSettled(page)
    const baseline = (await readCameraProbe(page)).at(-1)
    expect(baseline).toBeDefined()
    const trigger = page.getByRole('button', { name: 'Explore the desk', exact: true })
    await trigger.click()
    const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
    await expect(guide).toBeVisible()
    await expect(page.getByRole('button', { name: 'Discover The MacBook', exact: true })).toBeVisible()
    await guide.getByRole('button', { name: 'Field journal', exact: true }).click()
    await expect(page.locator('.studio')).toHaveAttribute('data-discovery', 'journal')
    await expectRenderingSettled(page)
    const journal = (await readCameraProbe(page)).at(-1)
    expect(journal).toBeDefined()
    expect(Math.hypot(journal!.x - baseline!.x, journal!.y - baseline!.y, journal!.z - baseline!.z),
      'Selecting a desk object must move the rendered camera, not just update the panel').toBeGreaterThan(1)
    await evidence(page, testInfo.outputPath('desk-guide-journal.png'))
    await page.getByRole('button', { name: 'Discover Selected work', exact: true }).click()
    await expect(page.locator('.studio')).toHaveAttribute('data-discovery', 'work')
    await expect(guide.getByRole('link', { name: /PulsePoll/ })).toBeVisible()
    await expectRenderingSettled(page)
    await guide.getByRole('button', { name: 'Close desk guide', exact: true }).click()
    await expect(guide).toHaveCount(0)
    await expect(trigger).toBeFocused()
    await expect(page.getByRole('button', { name: /^Discover / })).toHaveCount(0)
    await expectRenderingSettled(page)
    const restored = (await readCameraProbe(page)).at(-1)
    expect(restored).toBeDefined()
    expect(Math.hypot(restored!.x - baseline!.x, restored!.y - baseline!.y, restored!.z - baseline!.z)).toBeLessThan(0.1)
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'office')
  })

  test('the 3D journal enters the fitted MacBook directly into Field notes', async ({ page }) => {
    await readyRoom(page)
    await page.getByRole('button', { name: 'Explore the desk', exact: true }).click()
    const guide = page.getByRole('complementary', { name: 'Desk guide', exact: true })
    await guide.getByRole('button', { name: 'Field journal', exact: true }).click()
    await guide.getByRole('button', { name: 'Read field notes', exact: true }).click()
    await expect(page.locator('.studio')).toHaveAttribute('data-phase', 'desktop', { timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Expand desktop', exact: true })).toBeVisible()
    const notes = page.getByRole('dialog', { name: 'Field notes', exact: true })
    await expect(notes).toBeVisible()
    await expect(notes.getByRole('navigation', { name: 'Engineering notes', exact: true }).getByRole('button')).toHaveCount(6)
    await expect(page.locator('.studio-display')).not.toHaveClass(/studio-display-expanded/)
  })
})

test.describe('in-MacBook workspace flow', () => {
  test('apps announce state and projects open with focus and navigation back', async ({ page }) => {
    await readyRoom(page)
    await enterRoom(page)
    await page.getByRole('navigation', { name: 'Application dock' }).getByRole('button', { name: 'Open Projects', exact: true }).click()
    await expect(page.locator('.mac-desktop > [role="status"]')).toHaveText('Projects opened')
    const projects = page.getByRole('dialog', { name: 'Projects', exact: true })
    await projects.getByRole('textbox', { name: 'Search projects', exact: true }).fill('TalentGraph')
    await projects.getByRole('button').filter({ has: page.getByRole('heading', { name: 'TalentGraph AI', exact: true }) }).click()
    const project = page.getByRole('dialog', { name: 'TalentGraph AI', exact: true })
    await expect(project).toBeVisible()
    await expect(page.locator('.mac-desktop > [role="status"]')).toHaveText('TalentGraph AI opened')
    await expect(project.getByRole('button', { name: 'TalentGraph AI', exact: true })).toBeFocused()
    await expect(project.getByRole('link', { name: 'Full case study', exact: true })).toHaveAttribute('href', '/work/talentgraph-ai')
    await project.getByRole('button', { name: 'All projects', exact: true }).click()
    await expect(page.locator('.mac-desktop > [role="status"]')).toHaveText('Projects opened')
    await expect(projects.getByRole('textbox', { name: 'Search projects', exact: true })).toHaveValue('TalentGraph')
  })
})
