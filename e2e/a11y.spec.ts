import AxeBuilder from '@axe-core/playwright'
import { test, expect, type Page } from '@playwright/test'
import { ROUTES } from './helpers'

/**
 * Automated accessibility scan (axe-core) on every real route, plus the checks axe
 * cannot make: that alt text is meaningful rather than merely present, that heading
 * order is sane, and that the JSON-LD is real structured data.
 *
 * Scoped to WCAG 2.0/2.1/2.2 A + AA — the standard `docs/accessibility-strategy.md`
 * commits to. Best-practice rules are excluded deliberately: they are opinions, and a
 * gate that fails on opinions gets switched off.
 *
 * The hidden 3D workspace's `inert` handling is deliberately NOT touched. It is
 * correct, and `e2e/cinematic.spec.ts` already pins it in both directions.
 *
 * ── Every scan runs with reduced motion emulated, on purpose ─────────────────
 * The accessibility contract is about the SETTLED page. Scanning mid-animation
 * produces false `color-contrast` failures: `TerminalContact` reveals its rows with a
 * staggered opacity transition, so a scan that lands 400ms in flags the rows that are
 * still at opacity 0.4 as low-contrast. They are — for 360ms, by design, and WCAG does
 * not govern in-transition states. Reduced motion makes every reveal resolve
 * immediately, which is both the deterministic choice and a real user configuration.
 * (It also means `/` is scanned as the static studio entry; the interactive
 * desktop and Spotlight are scanned separately in studio.spec.ts.)
 *
 * Set per test with `page.emulateMedia`, never `test.use({ reducedMotion })`: in
 * Playwright 1.62 `reducedMotion` is not a top-level test option — it only exists under
 * `contextOptions`, so `test.use` accepts it in JS and silently does nothing. That is
 * what made an earlier "reduced motion" test quietly exercise the 3D path instead.
 */
const WCAG_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

function scan(page: Page) {
  return new AxeBuilder({ page }).withTags(WCAG_AA)
}

/** axe returns rich objects; this is what is actually useful in a failure message. */
function summarize(violations: Awaited<ReturnType<AxeBuilder['analyze']>>['violations']) {
  return violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => n.target.join(' ')),
  }))
}

test.describe('axe: every route', () => {
  for (const route of ROUTES) {
    test(`${route} has no WCAG A/AA violations`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(route, { waitUntil: 'networkidle' })
      const { violations } = await scan(page).analyze()
      expect(summarize(violations)).toEqual([])
    })
  }

  test('the 404 page has no WCAG A/AA violations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/no-such-route')
    const { violations } = await scan(page).analyze()
    expect(summarize(violations)).toEqual([])
  })
})

test.describe('axe: the open lightbox', () => {
  // A modal dialog is where a11y usually breaks, and it only exists after an
  // interaction — a page-load-only scan would never see it.
  test('the image lightbox has no WCAG A/AA violations while open', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/work/loop-ai-marketing-copilot')
    await page.getByRole('button', { name: /^Open image: / }).first().click()
    await expect(page.getByRole('dialog')).toBeVisible()

    // Scoped to the dialog subtree. A full-page scan here reports every piece of text
    // BEHIND the modal as low-contrast, which is true and intended: the backdrop dims
    // the page. That is what a full-screen modal is, not a defect to fix, and axe has
    // no way to know the content is occluded. The dialog's own contents are the thing
    // under test — the page behind it is scanned by the per-route tests above.
    const { violations } = await scan(page).include('[role="dialog"]').analyze()
    expect(summarize(violations)).toEqual([])
  })
})

test.describe('the checks axe cannot make', () => {
  test('every image has alt text that is either meaningful or explicitly empty', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const offenders: string[] = []
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' })
      offenders.push(
        ...(await page.evaluate((r) => {
          const bad: string[] = []
          for (const img of Array.from(document.images)) {
            const alt = img.getAttribute('alt')
            const src = img.currentSrc || img.src
            // A decorative image must opt out with alt="" — a MISSING alt is a bug.
            if (alt === null) {
              bad.push(`${r}: no alt attribute on ${src}`)
              continue
            }
            if (alt === '') continue
            // "Meaningful" is not testable, but these specific failures are: alt text
            // that is the filename, or that starts with "image of"/"picture of".
            const file = src.split('/').pop()?.split('?')[0] ?? ''
            if (file && alt.toLowerCase() === file.toLowerCase()) {
              bad.push(`${r}: alt is the filename on ${src}`)
            }
            if (/^(image|picture|photo|graphic) of /i.test(alt)) {
              bad.push(`${r}: alt starts with a redundant prefix — "${alt}"`)
            }
            if (alt.trim().length < 3) {
              bad.push(`${r}: alt is too short to mean anything — "${alt}" on ${src}`)
            }
          }
          return bad
        }, route)),
      )
    }
    expect(offenders).toEqual([])
  })

  test('heading order never skips a level, and there is exactly one h1', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const offenders: string[] = []
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: 'networkidle' })
      offenders.push(
        ...(await page.evaluate((r) => {
          const bad: string[] = []
          const levels = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6'))
            // Skip anything inside the hidden 3D workspace: it is `inert` and not
            // part of the document's reading order.
            .filter((h) => !h.closest('[inert]'))
            .map((h) => ({ level: Number(h.tagName[1]), text: h.textContent?.trim() ?? '' }))

          const h1s = levels.filter((l) => l.level === 1)
          if (h1s.length !== 1) bad.push(`${r}: ${h1s.length} h1 elements`)

          let previous = 0
          for (const { level, text } of levels) {
            if (previous && level > previous + 1) {
              bad.push(`${r}: h${previous} -> h${level} skips a level at "${text.slice(0, 40)}"`)
            }
            previous = level
          }
          return bad
        }, route)),
      )
    }
    expect(offenders).toEqual([])
  })

  test('JSON-LD is well-formed and carries the fields it claims', async ({ page }) => {
    await page.goto('/')
    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
    const parsed = blocks.map((raw) => JSON.parse(raw) as Record<string, unknown>)

    const person = parsed.find((b) => b['@type'] === 'Person')
    expect(person, 'no Person block').toBeDefined()
    expect(person!.name).toBeTruthy()
    expect(person!.url).toEqual(expect.stringMatching(/^https?:\/\//))

    const site = parsed.find((b) => b['@type'] === 'WebSite')
    expect(site, 'no WebSite block').toBeDefined()
    expect(site!.url).toEqual(expect.stringMatching(/^https?:\/\//))

    // Every block must be a real schema.org object, not a bag of strings.
    for (const block of parsed) {
      expect(block['@context']).toBe('https://schema.org')
      expect(typeof block['@type']).toBe('string')
    }
  })
})
