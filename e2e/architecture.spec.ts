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

      await expect(
        page.locator('img[src*="architecture-draft"]'),
        'a draft diagram is publicly rendered — the flag in src/content/architecture.ts must stay off until the owner verifies each one',
      ).toHaveCount(0)

      // Only diagrams checked against implementation are client-visible. Other
      // projects omit the architecture section instead of shipping placeholders.
      if (route === '/work/contentops-n8n') {
        await expect(page.locator('img[src="/images/projects/contentops-n8n/architecture.svg"]').first()).toBeVisible()
      } else if (route === '/work/pulsepoll') {
        await expect(page.locator('img[src="/images/projects/pulsepoll/architecture.svg"]').first()).toBeVisible()
      } else {
        await expect(page.getByRole('heading', { name: 'Architecture', exact: true })).toHaveCount(0)
      }
    })
  }
})
