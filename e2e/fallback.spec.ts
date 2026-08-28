import { test, expect, type Page } from '@playwright/test'
import { collectErrors, disableWebGL2 } from './helpers'

/**
 * The no-3D path. `useCanRender3D` sends reduced-motion, no-WebGL2, Save-Data,
 * low-core, low-memory and small coarse-pointer clients to `FlatWorkspace`, and
 * Three.js is never loaded for them.
 *
 * `ScenePoster` is deliberately NOT covered here: it is the fallback for
 * `CinematicSection`, which has no call sites (only comment references) — the live
 * home page is `HomeExperience`, whose fallback is `FlatWorkspace`. There is no
 * route from which a user can reach `ScenePoster`, so there is nothing to assert.
 * `/dev/poster` is a different thing again: a WebGL harness for capturing the hero
 * still, which renders the real 3D MacBook.
 *
 * Reduced motion is set with `page.emulateMedia`, not `test.use({ reducedMotion })`
 * — the latter did not reach `window.matchMedia` in this Chromium build, so the
 * suite silently exercised the 3D path while claiming to test the fallback.
 */

/** No WebGL canvas, and — the load-bearing part — no GLB and no Three.js chunk. */
async function expectNoWebGL(page: Page, requested: string[]) {
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(
    requested.filter((u) => u.includes('macbook-opt.glb')),
    'the 3D model must not be fetched on the fallback path',
  ).toEqual([])
  expect(
    requested.filter((u) => /three|SceneRoot/i.test(u)),
    'the Three.js chunk must not be fetched on the fallback path',
  ).toEqual([])
}

/** Loads home, scrolls the whole track, and asserts the flat content took over. */
async function expectFlatWorkspace(page: Page) {
  const errors = collectErrors(page)
  const requested: string[] = []
  page.on('request', (r) => requested.push(r.url()))

  await page.goto('/', { waitUntil: 'networkidle' })
  // Scroll the full page: on the 3D path the canvas only mounts on scroll, so a
  // no-canvas assertion at scroll 0 alone would pass even if 3D were active.
  await page.mouse.wheel(0, 4000)
  await page.waitForTimeout(1200)

  await expect(page.locator('#flat-about')).toBeVisible()
  await expect(page.locator('#flat-work')).toBeVisible()
  await expectNoWebGL(page, requested)

  expect(errors.page).toEqual([])
  expect(errors.console).toEqual([])
}

test.describe('fallback: reduced motion', () => {
  test('home renders the flat workspace with no WebGL', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    expect(
      await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
      'reduced-motion emulation did not take effect',
    ).toBe(true)

    await expectFlatWorkspace(page)

    // Content is not locked behind the animation: every project is a real link.
    await expect(page.locator('#flat-work').locator('..').getByRole('link')).toHaveCount(4)
  })
})

test.describe('fallback: no WebGL2', () => {
  test('home renders the flat workspace when getContext returns null', async ({ page }) => {
    await disableWebGL2(page)
    await expectFlatWorkspace(page)
  })
})

test.describe('fallback: phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('a small coarse-pointer viewport gets the flat workspace', async ({ page }) => {
    await expectFlatWorkspace(page)
  })
})

test.describe('fallback: Save-Data', () => {
  test('a Save-Data client gets the flat workspace', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', {
        configurable: true,
        get: () => ({ saveData: true }),
      })
    })
    await expectFlatWorkspace(page)
  })
})

test.describe('fallback: GLB unavailable', () => {
  test('a failed model load degrades instead of taking down the page', async ({ page }) => {
    // Proves the task-2 error boundary: <Suspense> catches pending, not thrown, so
    // without a boundary this becomes Next's route error page.
    await page.route('**/models/macbook-opt.glb', (route) => route.abort())
    const pageErrors: string[] = []
    page.on('pageerror', (e) => pageErrors.push(e.message))

    await page.goto('/')
    await page.mouse.wheel(0, 2000)
    await page.waitForTimeout(2500)

    // Still the real page: the hero survives and the route error page is absent.
    await expect(page.getByRole('heading', { level: 1, name: 'HARI K' })).toBeVisible()
    await expect(page.getByText('This part didn’t load')).toHaveCount(0)
    // And the content fallback took over.
    await expect(page.locator('#flat-about')).toBeVisible()

    // The loader's own rejection still reaches window.onerror — drei's GLTF cache
    // rejects a promise outside React's tree, and the boundary can only catch the
    // re-throw during render. That one message is expected; anything ELSE here
    // would mean the failure escaped the boundary.
    expect(
      pageErrors.filter((m) => !/Could not load .*macbook-opt\.glb/.test(m)),
      'the boundary must swallow everything except the loader rejection itself',
    ).toEqual([])
  })
})
