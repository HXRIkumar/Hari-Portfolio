import { test, expect } from '@playwright/test'
import { collectErrors, disableWebGL2 } from './helpers'

/**
 * The no-3D path. `useCanRender3D` sends reduced-motion, no-WebGL2, Save-Data,
 * low-core, low-memory and small coarse-pointer clients to a flat DOM workspace,
 * and Three.js is never loaded for them.
 *
 * Naming note: `ScenePoster` is the fallback for `CinematicSection`; the live home
 * page is `HomeExperience`, whose fallback is `FlatWorkspace` — the same idea, but
 * it carries the real About/Work content instead of a decorative CSS laptop.
 * `/dev/poster` renders ScenePoster itself and is covered separately below.
 */

/** No WebGL canvas, and — the load-bearing part — no GLB and no Three.js chunk. */
async function expectNoWebGL(page: import('@playwright/test').Page, requested: string[]) {
  await expect(page.locator('canvas')).toHaveCount(0)
  expect(
    requested.filter((u) => u.includes('macbook-opt.glb')),
    'the 3D model must not be fetched on the fallback path',
  ).toEqual([])
}

test.describe('fallback: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('home renders the flat workspace with no WebGL', async ({ page }) => {
    const errors = collectErrors(page)
    const requested: string[] = []
    page.on('request', (r) => requested.push(r.url()))

    await page.goto('/', { waitUntil: 'networkidle' })
    // Scroll the full page: the 3D path only mounts its canvas on scroll, so a
    // no-canvas assertion at scroll 0 alone would pass even if 3D were active.
    await page.mouse.wheel(0, 4000)
    await page.waitForTimeout(1200)

    await expect(page.locator('#flat-about')).toBeVisible()
    await expect(page.locator('#flat-work')).toBeVisible()
    await expectNoWebGL(page, requested)

    // Content is not locked behind the animation: every project is a real link.
    await expect(page.locator('#flat-work').locator('..').getByRole('link')).toHaveCount(4)

    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
  })
})

test.describe('fallback: no WebGL2', () => {
  test('home renders the flat workspace when getContext returns null', async ({ page }) => {
    await disableWebGL2(page)
    const errors = collectErrors(page)
    const requested: string[] = []
    page.on('request', (r) => requested.push(r.url()))

    await page.goto('/', { waitUntil: 'networkidle' })
    await page.mouse.wheel(0, 4000)
    await page.waitForTimeout(1200)

    await expect(page.locator('#flat-about')).toBeVisible()
    await expectNoWebGL(page, requested)

    expect(errors.page).toEqual([])
    expect(errors.console).toEqual([])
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
    expect(pageErrors, 'the boundary must swallow the throw').toEqual([])
  })
})

test.describe('ScenePoster', () => {
  test('the poster harness renders with zero WebGL', async ({ page }) => {
    const requested: string[] = []
    page.on('request', (r) => requested.push(r.url()))

    await page.goto('/dev/poster', { waitUntil: 'networkidle' })
    await expect(page.getByText('HARI OS')).toBeVisible()
    await expect(page.getByText('Workspace ready_')).toBeVisible()
    expect(requested.filter((u) => u.includes('macbook-opt.glb'))).toEqual([])
  })
})
