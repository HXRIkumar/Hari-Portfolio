import { expect, test, type Page } from '@playwright/test'
import { THEME_COLOR } from '@/lib/theme'
import { hydrated, storeTheme, type Theme } from './helpers'

/** Canvas colours from globals.css, as getComputedStyle reports them. */
const CANVAS: Record<Theme, string> = { light: 'rgb(246, 243, 236)', dark: 'rgb(21, 20, 18)' }

/** The page's theme as a visitor sees it: attribute, canvas colour and toggle label. */
async function expectTheme(page: Page, theme: Theme) {
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
  await expect(page.locator('html')).toHaveCSS('color-scheme', theme)
  await expect(page.locator('body')).toHaveCSS('background-color', CANVAS[theme])
  const other: Theme = theme === 'dark' ? 'light' : 'dark'
  await expect(toggle(page)).toHaveAccessibleName(`Switch to ${other} theme`)
}

/**
 * The browser-UI metas. Browsers use the first color-scheme and theme-color meta in
 * tree order, so that is the one checked.
 */
async function expectMetas(page: Page, theme: Theme) {
  await expect(page.locator('meta[name="color-scheme"]')).toHaveCount(1)
  await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1)
  await expect(page.locator('meta[name="color-scheme"]').first()).toHaveAttribute('content', theme)
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute('content', THEME_COLOR[theme])
}

const toggle = (page: Page) => page.getByRole('banner').getByRole('button', { name: /theme/ })

test.describe('theme', () => {
  test('light by default, even when the system prefers dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/')
    await hydrated(page)
    await expectTheme(page, 'light')
    await expectMetas(page, 'light')
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull()
  })

  test('the toggle switches, and the choice survives navigation and reload', async ({ page }) => {
    await page.goto('/')
    await hydrated(page)
    await toggle(page).click()
    await expectTheme(page, 'dark')
    await expectMetas(page, 'dark')
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('dark')

    // Client-side navigation keeps it.
    await page.getByRole('banner').getByRole('link', { name: 'Work', exact: true }).click()
    await expect(page).toHaveURL('/work')
    await expectTheme(page, 'dark')

    // A full load and a reload keep it.
    await page.goto('/work/kist')
    await hydrated(page)
    await expectTheme(page, 'dark')
    await expectMetas(page, 'dark')
    await page.reload()
    await hydrated(page)
    await expectTheme(page, 'dark')
    await expectMetas(page, 'dark')

    // And back to light.
    await toggle(page).click()
    await expectTheme(page, 'light')
    await page.reload()
    await hydrated(page)
    await expectTheme(page, 'light')
    await expectMetas(page, 'light')
  })

  // The metas live in the root layout's head, which client-side navigation never re-renders,
  // so a dark choice keeps a dark theme-color (the phone browser bar).
  test('the browser-UI metas follow the chosen theme after client-side navigation', async ({ page }) => {
    await page.goto('/')
    await hydrated(page)
    await toggle(page).click()
    await expectMetas(page, 'dark')
    await page.getByRole('banner').getByRole('link', { name: 'Work', exact: true }).click()
    await expect(page).toHaveURL('/work')
    await expectTheme(page, 'dark')
    await expectMetas(page, 'dark')
  })

  test('a stored choice applies before first paint', async ({ page }) => {
    await storeTheme(page, 'dark')
    // Record the theme the moment <body> first exists, before anything can paint,
    // and again on the first animation frame.
    await page.addInitScript(() => {
      const w = window as unknown as { seen: Record<string, string | undefined> }
      w.seen = {}
      new MutationObserver((_, observer) => {
        if (document.body) {
          w.seen.body = document.documentElement.dataset.theme
          w.seen.scheme = document.querySelector('meta[name="color-scheme"]')?.getAttribute('content') ?? undefined
          observer.disconnect()
        }
      }).observe(document, { childList: true, subtree: true })
      requestAnimationFrame(() => {
        w.seen.frame = document.documentElement.dataset.theme
      })
    })
    await page.goto('/about')
    const seen = await page.evaluate(() => (window as unknown as { seen: Record<string, string> }).seen)
    expect(seen).toEqual({ body: 'dark', scheme: 'dark', frame: 'dark' })
    await hydrated(page)
    await expectTheme(page, 'dark')
    await expectMetas(page, 'dark')
  })

  test('a junk stored value falls back to light', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('theme', 'purple'))
    await page.goto('/')
    await hydrated(page)
    await expectTheme(page, 'light')
  })

  test('the toggle has an accessible name, state and a 44px target', async ({ page, isMobile }) => {
    await page.goto('/')
    await hydrated(page)
    const button = toggle(page)
    await expect(button).toHaveAccessibleName('Switch to dark theme')
    const box = (await button.boundingBox())!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
    // Only the icon for the theme you would switch to is shown.
    await expect(button.locator('svg:visible')).toHaveCount(1)
    if (!isMobile) {
      await button.focus()
      await page.keyboard.press('Enter')
      await expect(button).toHaveAccessibleName('Switch to light theme')
      await expect(button).toBeFocused()
      await page.keyboard.press('Space')
      await expect(button).toHaveAccessibleName('Switch to dark theme')
    }
  })

  test('two tabs: a new page picks up the stored choice', async ({ context }) => {
    const first = await context.newPage()
    await first.goto('/')
    await hydrated(first)
    await toggle(first).click()
    const second = await context.newPage()
    await second.goto('/resume')
    await hydrated(second)
    await expectTheme(second, 'dark')
    await expectMetas(second, 'dark')
  })
})
