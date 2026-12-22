import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'

/** The design rules this site is held to, measured in the browser rather than read from the CSS. */
const PAGES = ['/', '/work', '/case-studies/switchboard', '/work/loop-ai-marketing-copilot']
const PALETTES = ['midnight', 'daylight', 'dusk'] as const
const PHONE = { viewport: { width: 428, height: 746 }, hasTouch: true, isMobile: true }

async function textStyles(page: Page) {
  return page.evaluate(() => {
    const out: { text: string; size: number; weight: number }[] = []
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walk.nextNode()) {
      const text = walk.currentNode.textContent!.trim()
      const el = walk.currentNode.parentElement!
      if (!text || !el.checkVisibility() || el.closest('.sr-only, script, style, svg')) continue
      const style = getComputedStyle(el)
      out.push({ text: text.slice(0, 40), size: parseFloat(style.fontSize), weight: Number(style.fontWeight) })
    }
    return out
  })
}

test('no text is under 13px, small text is never thin, and running text is at least 16px', async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path)
    const styles = await textStyles(page)
    expect(styles.length).toBeGreaterThan(20)
    expect(styles.filter((s) => s.size < 13), path).toEqual([])
    expect(styles.filter((s) => s.size < 18 && s.weight < 400), path).toEqual([])
    const small = await page.locator('main p, main li, main dd').evaluateAll((els) => els
      .filter((el) => el.checkVisibility() && el.textContent!.trim().length > 90 && parseFloat(getComputedStyle(el).fontSize) < 15)
      .map((el) => el.textContent!.slice(0, 50)))
    expect(small, path).toEqual([])
  }
  await page.goto('/')
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize))).toBeGreaterThanOrEqual(16)
})

test('one button steps through three palettes, and the choice survives a reload', async ({ page }) => {
  await page.goto('/')
  const button = page.getByRole('button', { name: /Change colours/ })
  await expect(button).toHaveCount(1)
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  const seen = [await background()]
  for (const name of ['Daylight', 'Dusk']) {
    await button.click()
    await expect(button).toHaveAccessibleName(new RegExp(name))
    seen.push(await background())
  }
  expect(new Set(seen).size).toBe(3)
  await page.reload()
  await expect(button).toHaveAccessibleName(/Dusk/)
  expect(await background()).toBe(seen[2])
})

test('inside a palette every neutral has the same hue', async ({ page }) => {
  for (const palette of PALETTES) {
    await page.goto(`/?palette=${palette}`)
    const hues = await page.evaluate(() => {
      const names = ['bg', 'surface-1', 'surface-2', 'surface-3', 'border', 'border-strong', 'fg', 'fg-muted', 'fg-subtle']
      const probe = document.body.appendChild(document.createElement('i'))
      return names.map((name) => {
        probe.style.color = `var(--color-${name})`
        return Number(getComputedStyle(probe).color.match(/oklch\([\d.]+ [\d.]+ ([\d.]+)/)?.[1])
      })
    })
    expect(new Set(hues).size, `${palette}: ${hues}`).toBe(1)
  }
})

test.describe('phone', () => {
  test.use(PHONE)

  test('nothing scrolls sideways, no button wraps, and the home page is at most 14 screens', async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path)
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0)
      const wrapped = await page.locator('button, .btn, a[class*="bg-fg"]').evaluateAll((els) => els
        .filter((el) => el.checkVisibility() && el.textContent!.trim())
        .filter((el) => {
          const range = document.createRange()
          range.selectNodeContents(el)
          const tops = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 8).map((r) => r.top)
          return Math.max(...tops) - Math.min(...tops) > 14
        }).map((el) => el.textContent))
      expect(wrapped, path).toEqual([])
    }
    await page.goto('/')
    const screens = await page.evaluate(() => document.documentElement.scrollHeight / window.innerHeight)
    expect(screens).toBeLessThanOrEqual(14)
  })
})

test('every control shows a focus ring', async ({ page }) => {
  await page.goto('/')
  const missing: string[] = []
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    const ring = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement
      const style = getComputedStyle(el)
      return { name: el.textContent!.trim().slice(0, 30), ok: el === document.body || (style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2) }
    })
    if (!ring.ok) missing.push(ring.name)
  }
  expect(missing).toEqual([])
})

test('highlights run past their text, quotes hang outside it, and code has slashed zeros', async ({ page }) => {
  await page.goto('/')
  const mark = page.locator('mark').first()
  expect(await mark.evaluate((el) => {
    const s = getComputedStyle(el)
    return parseFloat(s.paddingLeft) > 2 && parseFloat(s.paddingRight) > 2 && s.boxDecorationBreak === 'clone'
  })).toBe(true)
  const quote = page.locator('.tale__takeaway p').first()
  expect(await quote.evaluate((el) => {
    const s = getComputedStyle(el, '::before')
    return s.position === 'absolute' && parseFloat(s.translate) < -5
  })).toBe(true)
  await expect(page.locator('#open-source code').first()).toHaveCSS('font-feature-settings', '"zero"')
})

test('the company name stays in the experience and case-study parts', async ({ page }) => {
  await page.goto('/')
  const outside = await page.evaluate(() => {
    const copy = document.body.cloneNode(true) as HTMLElement
    copy.querySelectorAll('#work, .xp, script, style').forEach((el) => el.remove())
    return copy.textContent!.match(/xeno|forward[- ]deployed|\bFDE\b/gi) ?? []
  })
  expect(outside).toEqual([])
})

for (const palette of ['daylight', 'dusk']) {
  test(`the ${palette} palette has no WCAG A/AA violations, contrast included`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    for (const path of PAGES) {
      await page.goto(`${path}?palette=${palette}`)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).slice(0, 3)}`), path).toEqual([])
    }
  })
}
