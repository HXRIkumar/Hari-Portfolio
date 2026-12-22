import { test, expect } from '@playwright/test'

/**
 * The legacy routes in next.config.ts. Asserted twice: as raw HTTP (so the
 * status code and Location header are pinned, which is what search engines read)
 * and through a real navigation (so the destination actually renders).
 */
const REDIRECTS = [
  { from: '/research', to: '/', renders: 'AI Engineer' },
  { from: '/experience', to: '/', renders: 'AI Engineer' },
] as const

test.describe('legacy redirects', () => {
  for (const { from, to } of REDIRECTS) {
    test(`${from} permanently redirects to ${to}`, async ({ request }) => {
      const res = await request.get(from, { maxRedirects: 0 })
      // Next emits 308 for `permanent: true` — it preserves the method, unlike 301.
      expect(res.status(), `status for ${from}`).toBe(308)
      expect(res.headers()['location'], `location for ${from}`).toBe(to)
    })
  }

  for (const { from, to, renders } of REDIRECTS) {
    test(`${from} navigation lands on ${to}`, async ({ page }) => {
      await page.goto(from)
      await expect(page).toHaveURL(new RegExp(`${to.replace('/', '\\/')}$`))
      await expect(page.getByRole('heading', { level: 1 })).toContainText(renders)
    })
  }

  test('/resume serves the current résumé PDF', async ({ request }) => {
    const hop = await request.get('/resume', { maxRedirects: 0 })
    // Temporary on purpose: the file behind it will change.
    expect(hop.status()).toBe(307)
    const pdf = await request.get('/resume')
    expect(pdf.headers()['content-type']).toContain('application/pdf')
  })
})
