import { test, expect, type Page } from '@playwright/test'
import { collectErrors, scrollTo, TRACK } from './helpers'

/**
 * The boot cinematic, asserted at FIXED scroll positions rather than by waiting for
 * an animation to "look done". Everything visual about the boot lives in WebGL, so
 * these assertions read the DOM overlays that HomeExperience drives from the same
 * scroll value — hero, Apple logo, greeting, and the in-screen browser. If the
 * progress mapping drifts, the overlays drift with it and these fail.
 *
 * Track geometry (measured at 1440x900): 370vh = 3330px from document top, so
 * track progress `tp` runs over 2430px. See TRACK in helpers.ts.
 *
 * Boot windows from HomeExperience: hero clears by tp 0.10, Apple logo 0.14→0.37,
 * greeting 0.34→0.51, browser fades in 0.47→0.55 and becomes interactive above 0.6
 * opacity, exit (laptop recedes) 0.81→1.0.
 */

/**
 * Serial, and the whole file in one worker: every test here mounts a real WebGL
 * scene. Running several at once on one GPU starves the rAF loop the assertions
 * read from, and `evaluate`/`click` time out on a page that is fine — a false red.
 *
 * The timeout is raised well above the suite default too. These tests are genuinely
 * slow — 12–35s each: a GLB parse, a canvas mount, and damped camera motion that has
 * to settle before anything can be read. At the 45s default they passed in isolation
 * and intermittently failed inside the full suite, purely from contention with the
 * axe scans running alongside. Slow is not the same as broken.
 */
test.describe.configure({ mode: 'serial', timeout: 120_000 })

const BOOTED = 0.55 // browser fully faded in, exit not started
const RECEDED = 0.95 // laptop has receded; the browser must be gone and inert

/** The positioned wrapper HomeExperience drives — parent of the browser group. */
function browserWrap(page: Page) {
  return page.locator('div:has(> [role="group"][aria-label="Hari K — workspace browser"])').first()
}

/**
 * The hero identity layer. Note it is faded with inline opacity, not unmounted, so
 * Playwright still calls it "visible" at opacity 0 — these tests assert the opacity
 * HomeExperience wrote, which is the thing under test.
 */
function heroLayer(page: Page) {
  // `.last()`: the sticky stage wrapper also carries an inline opacity and also
  // contains the h1; the hero layer is the inner (later in document order) one.
  return page
    .locator('section[aria-label="Hari K — workspace"] div[style*="opacity"]')
    .filter({ has: page.getByRole('heading', { level: 1, name: 'HARI K' }) })
    .last()
}

/** Reads the inline opacity HomeExperience writes each frame (never a class). */
function inlineOpacity(locator: ReturnType<Page['locator']>) {
  return locator.evaluate((el) => Number((el as HTMLElement).style.opacity))
}

test.describe('boot cinematic', () => {
  test('at scroll 0 the hero owns the screen and the browser is inert', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })

    await expect(page.getByRole('heading', { level: 1, name: 'HARI K' })).toBeVisible()
    // The in-screen browser exists in the DOM from the start (it is scroll-driven,
    // not conditionally rendered), so it MUST be inert or it steals tab stops.
    const wrap = browserWrap(page)
    await expect(wrap).toHaveAttribute('inert', '')
    expect(await inlineOpacity(wrap)).toBe(0)
  })

  test('reaches the booted end state at a fixed scroll position', async ({ page }) => {
    const errors = collectErrors(page)
    const requested: string[] = []
    page.on('request', (r) => requested.push(r.url()))

    await page.goto('/', { waitUntil: 'networkidle' })
    await scrollTo(page, TRACK.scrollFor(BOOTED))

    // The 3D path is genuinely active: canvas mounted, model fetched.
    await expect(page.locator('canvas')).toHaveCount(1)
    expect(
      requested.filter((u) => u.includes('macbook-opt.glb')),
      'the cinematic must load the optimized GLB',
    ).not.toEqual([])

    // End state: the hero identity layer has faded out and stopped taking clicks...
    const hero = heroLayer(page)
    expect(await inlineOpacity(hero)).toBeLessThan(0.02)
    expect(await hero.evaluate((el) => (el as HTMLElement).style.pointerEvents)).toBe('none')

    // ...and the browser is fully opaque, interactive, and no longer inert.
    const wrap = browserWrap(page)
    expect(await inlineOpacity(wrap)).toBe(1)
    await expect(wrap).not.toHaveAttribute('inert', /.*/)
    expect(await wrap.evaluate((el) => (el as HTMLElement).style.pointerEvents)).toBe('auto')

    // The browser is projected onto the screen rect, not left at zero size.
    const box = await wrap.boundingBox()
    expect(box, 'browser wrapper has no box').not.toBeNull()
    expect(box!.width).toBeGreaterThan(300)
    expect(box!.height).toBeGreaterThan(150)

    await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible()
    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
  })

  test('the laptop recedes and re-inerts the browser at the end of the track', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await scrollTo(page, TRACK.scrollFor(RECEDED))

    const wrap = browserWrap(page)
    expect(await inlineOpacity(wrap)).toBeLessThan(0.3)
    await expect(wrap).toHaveAttribute('inert', '')
  })
})

test.describe('in-MacBook workspace flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' })
    await scrollTo(page, TRACK.scrollFor(BOOTED))
  })

  test('the section tabs announce the active section', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Hari K — workspace browser' })
    const live = group.getByRole('status')
    await expect(live).toHaveText('About section')

    await group
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('button', { name: 'Work' })
      .click()
    await expect(live).toHaveText('Work section')
  })

  test('a project opens as a case study in-screen and Back returns', async ({ page }) => {
    const group = page.getByRole('group', { name: 'Hari K — workspace browser' })
    const live = group.getByRole('status')

    await group
      .getByRole('navigation', { name: 'Sections' })
      .getByRole('button', { name: 'Work' })
      .click()
    await group.getByRole('button').filter({ hasText: 'TalentGraph AI' }).first().click()

    await expect(live).toHaveText('Opened case study: TalentGraph AI')
    // Focus lands on the case-study heading, not left behind on the card.
    await expect(group.locator('[data-cs-focus]')).toBeFocused()

    // exact: the case study also has a footer "← Back to work" button.
    await group.getByRole('button', { name: 'Back to work', exact: true }).click()
    await expect(live).toHaveText('Work section')
  })
})
