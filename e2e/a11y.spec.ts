import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { PAGES, hydrated, settled, storeTheme, type Theme } from './helpers'

const THEMES: Theme[] = ['light', 'dark']
const WIDTHS = [320, 375, 428, 1440]

test.describe('axe', () => {
  for (const theme of THEMES) {
    for (const route of PAGES) {
      test(`${route} in ${theme} has no serious or critical violations`, async ({ page }) => {
        await storeTheme(page, theme)
        await page.goto(route)
        await hydrated(page)
        await settled(page)
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme)

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze()
        const blocking = violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
        expect(blocking, blocking.join('\n')).toEqual([])
      })
    }
  }
})

test('no horizontal scroll at 320, 375, 428 and 1440 on any page', async ({ page }) => {
  test.setTimeout(90_000)
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 })
    for (const route of PAGES) {
      await page.goto(route)
      await settled(page)
      // body clips horizontal overflow, so scrollWidth alone would hide a too-wide
      // element: look for any visible box that crosses either edge.
      const result = await page.evaluate(() => {
        const doc = document.documentElement
        const cut = [...document.querySelectorAll('body *')]
          .filter((el) => {
            const r = el.getBoundingClientRect()
            if (r.width === 0 || r.height === 0) return false
            // Result tables scroll inside their own labelled region; hidden text is 1px.
            if (el.closest('[role="region"], .visually-hidden')) return false
            return r.right > doc.clientWidth + 1 || r.left < -1
          })
          .slice(0, 3)
          .map((el) => `<${el.tagName.toLowerCase()} class="${el.className}">`)
        return { scroll: doc.scrollWidth, client: doc.clientWidth, cut }
      })
      expect(result.scroll, `${route} at ${width}px scrolls sideways`).toBeLessThanOrEqual(result.client)
      expect(result.cut, `${route} at ${width}px has content past the edge`).toEqual([])
    }
  }
})

test('document structure: headings in order, alt text, scoped table headers, landmarks', async ({ page }) => {
  for (const route of PAGES) {
    await page.goto(route)

    // Headings start at h1 and never skip a level going down.
    const levels = await page.locator('h1, h2, h3, h4, h5, h6').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])))
    expect(levels[0], `${route} starts with h1`).toBe(1)
    levels.forEach((level, i) => {
      if (i > 0) expect(level - levels[i - 1], `${route} heading ${i} jumps from h${levels[i - 1]} to h${level}`).toBeLessThanOrEqual(1)
    })
    expect(levels.filter((l) => l === 1), `${route} has one h1`).toHaveLength(1)

    // Every image has alt text (empty only when marked decorative).
    const images = await page.locator('img').evaluateAll((imgs) =>
      imgs.map((img) => ({ src: img.getAttribute('src'), alt: img.getAttribute('alt'), hidden: !!img.closest('[aria-hidden="true"]') })),
    )
    for (const img of images) expect(img.alt, `${route} img ${img.src}`).not.toBeNull()
    // Inline SVGs are decorative unless labelled.
    const svgs = await page.locator('svg').evaluateAll((els) =>
      els.filter((s) => s.getAttribute('aria-hidden') !== 'true' && !s.closest('[aria-hidden="true"]') && !s.getAttribute('aria-label') && s.getAttribute('role') !== 'img').length,
    )
    expect(svgs, `${route} unlabelled, unhidden svg`).toBe(0)

    // Tables have a caption and every header cell is scoped.
    for (const table of await page.locator('table').all()) {
      await expect(table.locator('caption'), `${route} table caption`).toHaveCount(1)
      const unscoped = await table.locator('th').evaluateAll((ths) => ths.filter((th) => !['col', 'row', 'colgroup', 'rowgroup'].includes(th.getAttribute('scope') ?? '')).length)
      expect(unscoped, `${route} th without scope`).toBe(0)
      await expect(table.locator('thead th[scope="col"]').first()).toBeAttached()
    }

    // One of each main landmark, and a language.
    await expect(page.getByRole('banner')).toHaveCount(1)
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(page.getByRole('contentinfo')).toHaveCount(1)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  }
})

test('keyboard focus is visible on links and the toggle', async ({ page, isMobile }) => {
  test.skip(isMobile, 'needs a keyboard')
  await page.goto('/')
  await hydrated(page)
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab')
    // The ring may sit on the element or on its ::before (the round theme toggle).
    const visible = await page.evaluate(() => {
      const el = document.activeElement!
      return [getComputedStyle(el), getComputedStyle(el, '::before')].some(
        (s) => (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || s.boxShadow !== 'none',
      )
    })
    expect(visible, `focus ring on tab stop ${i + 1}`).toBe(true)
  }
})
