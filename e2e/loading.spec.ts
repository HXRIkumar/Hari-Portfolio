import { test, expect, type Page } from '@playwright/test'

/**
 * The motion contract of the route loading state (`app/loading.tsx` +
 * `.loading-track` in `app/globals.css`): the sweep animates normally, and under
 * `prefers-reduced-motion: reduce` it FREEZES rather than disappearing — the bar is
 * the "still working" signal and has to survive.
 *
 * ── Why this tests the CSS and not the router ────────────────────────────────
 * `app/loading.tsx` cannot be deterministically observed through a real navigation
 * on this site. Measured, over repeated runs against `next start`:
 *
 *  · Every route is statically generated and `next/link` prefetches the destination
 *    as soon as the link is in the viewport, so a normal click resolves from the
 *    router cache with no suspense at all — nothing to see.
 *  · Delay every RSC request (prefetch included) and the click coalesces with the
 *    in-flight prefetch. Next then shows the loading boundary only SOMETIMES:
 *    `seen` was true in 2 of 6 identical runs. It is scheduling-dependent.
 *  · Abort the prefetch instead and the click stops being a client-side navigation
 *    altogether — it becomes a full document load (the injected probe object is wiped
 *    and the URL changes instantly, with the delay never applied). Prerendered HTML
 *    is served, and again there is no loading state.
 *
 * An earlier version of this file appeared to cover the full flow. It did not: its
 * "and then it hands over to the real page" assertion used
 * `getByRole('heading', { level: 1 })`, which matched the ORIGIN page's own h1 while
 * the browser had never left it. It passed while proving nothing. Rather than keep a
 * flaky test of a race, this file pins the part that is a real, testable contract,
 * and states plainly what is not covered.
 *
 * NOT covered here: that Next actually mounts `app/loading.tsx` during a slow
 * navigation. That is Next's own Suspense behaviour, and on a fully static site with
 * prefetching a visitor may rarely see it at all.
 */

/** Injects the loading markup so the real stylesheet styles it, and reads the sweep. */
async function readSweep(page: Page) {
  return page.evaluate(() => {
    const host = document.createElement('div')
    host.setAttribute('data-test-loading', '')
    host.innerHTML = '<div class="loading-track"></div>'
    document.body.appendChild(host)
    const track = host.firstElementChild as HTMLElement
    const after = getComputedStyle(track, '::after')
    const result = {
      animationName: after.animationName,
      width: after.width,
      trackHeight: getComputedStyle(track).height,
      present: after.content !== 'none',
    }
    host.remove()
    return result
  })
}

test.describe('route loading state — motion contract', () => {
  test('the sweep animates when motion is allowed', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' })
    const sweep = await readSweep(page)

    expect(sweep.present, 'the ::after sweep element must exist').toBe(true)
    expect(sweep.animationName).toBe('loading-sweep')
    // A 2px rail with a partial-width sweep: indeterminate by construction, because
    // there is no real progress figure to report.
    expect(sweep.trackHeight).toBe('2px')
    expect(sweep.width).not.toBe(sweep.trackHeight)
  })

  test('the sweep freezes — and the bar stays — under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/contact', { waitUntil: 'load' })
    const sweep = await readSweep(page)

    expect(sweep.animationName, 'the sweep must not animate under reduced motion').toBe('none')
    expect(sweep.present, 'the bar itself must NOT be removed — it is the status signal').toBe(
      true,
    )
  })
})
