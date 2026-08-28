import { test, expect } from '@playwright/test'
import { ROUTES } from './helpers'

const CASE_STUDIES = ROUTES.filter((r) => r.startsWith('/work/'))

/**
 * The invariant: **a `-draft` architecture diagram must never reach a visitor.**
 *
 * Four drafts exist in `public/images/projects/<slug>/architecture-draft.svg`,
 * generated from each case study's own prose and behind an off-by-default flag
 * (`src/content/architecture.ts`). A diagram is read as a factual claim about a
 * system the reader cannot inspect, so shipping an unverified one is worse than the
 * placeholder it replaces.
 *
 * This test is written to survive the owner enabling real diagrams: it forbids the
 * `-draft` filename, not diagrams in general. Verified diagrams land under a
 * different name and this stays green.
 */
test.describe('architecture diagrams', () => {
  for (const route of CASE_STUDIES) {
    test(`${route} ships no draft diagram`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' })

      const section = page.locator('section, div').filter({
        has: page.getByRole('heading', { name: 'Architecture', exact: true }),
      })
      await expect(section.first()).toBeVisible()

      await expect(
        page.locator('img[src*="architecture-draft"]'),
        'a draft diagram is publicly rendered — the flag in src/content/architecture.ts must stay off until the owner verifies each one',
      ).toHaveCount(0)

      // With no diagram enabled, the honest placeholder must still be there —
      // badge included, so a visitor is never misled about what they are seeing.
      await expect(page.getByText('Architecture diagram — placeholder')).toBeVisible()
      await expect(page.getByText('Placeholder').first()).toBeVisible()
    })
  }
})
