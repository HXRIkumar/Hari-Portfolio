import { test, expect, type Page } from '@playwright/test'

/**
 * The motion contract of the route loading state (`app/loading.tsx` +
 * `.loader-mark` in `app/globals.css`): the HK mark draws itself normally, and under
 * `prefers-reduced-motion: reduce` it is shown WHOLE and still rather than disappearing —
 * the mark is the "still working" signal and has to survive.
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

/** Injects the loading markup so the real stylesheet styles it, and reads the stroke. */
async function readMark(page: Page) {
  return page.evaluate(() => {
    const host = document.createElement('div')
    host.setAttribute('data-test-loading', '')
    host.innerHTML =
      '<svg class="loader-mark" viewBox="0 0 36 32" width="44" height="40"><path d="M5 3v26" pathLength="1" stroke="currentColor"/></svg>'
    document.body.appendChild(host)
    const path = host.querySelector('path') as SVGPathElement
    const style = getComputedStyle(path)
    const result = {
      animationName: style.animationName,
      dashOffset: style.strokeDashoffset,
      opacity: style.opacity,
    }
    host.remove()
    return result
  })
}

test.describe('route loading state — motion contract', () => {
  test('the mark draws itself when motion is allowed', async ({ page }) => {
    await page.goto('/contact', { waitUntil: 'load' })
    const mark = await readMark(page)

    expect(mark.animationName).toBe('loader-draw')
  })

  test('the mark is whole and still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/contact', { waitUntil: 'load' })
    const mark = await readMark(page)

    expect(mark.animationName, 'the mark must not animate under reduced motion').toBe('none')
    expect(mark.dashOffset, 'the whole mark must show — it is the status signal').toMatch(/^0(px)?$/)
    expect(mark.opacity).toBe('1')
  })
})
