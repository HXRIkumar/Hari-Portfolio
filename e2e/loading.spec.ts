import { test, expect, type Page } from '@playwright/test'

/**
 * `app/loading.tsx`. Every route is statically generated, so on a normal connection
 * this state is a frame or two and asserting it would be a race. To test it at all,
 * the RSC payload for the destination is held back deliberately — that is the slow
 * case the file exists for.
 *
 * Client-side navigation, not `goto`: a full document load never shows a
 * `loading.tsx`, it just serves the prerendered HTML.
 *
 * Two things have to be defeated, in this order:
 *  1. `next/link` **prefetches** the destination's RSC payload as soon as the link
 *     enters the viewport. If that lands, the click resolves from the router cache
 *     with no suspense at all. Prefetches are identified by the
 *     `Next-Router-Prefetch` header and aborted.
 *  2. The real navigation request is then delayed, which is what opens the boundary.
 * Both routes are installed BEFORE `goto`, or the prefetch has already happened.
 */
// Deliberately generous. At 1500ms this passed alone and flaked in the full suite:
// under worker contention Playwright's first poll can land after the payload has
// already arrived, and the state it is looking for is gone. The window has to be
// wider than any scheduling hiccup, not merely wider than the render.
const NAV_DELAY_MS = 5000

/** Aborts RSC prefetches and slows the real navigation, so loading.tsx is observable. */
async function slowRscNavigation(page: Page) {
  await page.route(/_rsc=/, async (route) => {
    if (route.request().headers()['next-router-prefetch'] === '1') return route.abort()
    await new Promise((r) => setTimeout(r, NAV_DELAY_MS))
    await route.continue()
  })
}

// One worker for this file: both tests hold a navigation open for 5s, and running
// them against each other only adds contention to the thing being timed.
test.describe.configure({ mode: 'serial' })

test.describe('route loading state', () => {
  test('a slow client-side navigation shows the loading state, then the page', async ({
    page,
  }) => {
    await slowRscNavigation(page)
    await page.goto('/contact', { waitUntil: 'networkidle' })

    await page.getByRole('navigation').getByRole('link', { name: 'Work' }).first().click()

    // The loading state, including what a screen reader is told.
    await expect(page.getByText('Opening workspace_')).toBeVisible()
    await expect(page.getByRole('status')).toHaveText('Loading page')
    // The site chrome must survive the transition — only the content area swaps.
    await expect(page.getByRole('banner')).toBeVisible()

    // ...and it hands over to the real page rather than getting stuck.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('Opening workspace_')).toHaveCount(0)
  })

  test('the loading bar is frozen, not removed, under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await slowRscNavigation(page)
    await page.goto('/contact', { waitUntil: 'networkidle' })

    await page.getByRole('navigation').getByRole('link', { name: 'Work' }).first().click()
    await expect(page.getByText('Opening workspace_')).toBeVisible()

    const bar = page.locator('.loading-track')
    await expect(bar).toBeVisible()
    // The sweep is on ::after — read the pseudo-element, not the track itself.
    const animation = await bar.evaluate(
      (el) => getComputedStyle(el, '::after').animationName,
    )
    expect(animation, 'the sweep must not animate under reduced motion').toBe('none')
  })
})
