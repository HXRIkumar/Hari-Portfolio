import { expect, test } from '@playwright/test'
import nextConfig from '../next.config'
import { ROUTES } from './helpers'

for (const route of ROUTES) {
  test(`${route} answers 200 with one h1`, async ({ page }) => {
    const response = await page.goto(route)
    expect(response?.status()).toBe(200)
    await expect(page.locator('h1')).toHaveCount(1)
  })
}

test('an unknown case study is a real 404', async ({ page }) => {
  const response = await page.goto('/work/no-such-project')
  expect(response?.status()).toBe(404)
  await expect(page.locator('h1')).toHaveCount(1)
})

test('every redirect in next.config.ts lands on its target', async ({ page, request }) => {
  const redirects = (await nextConfig.redirects?.()) ?? []
  expect(redirects.length).toBeGreaterThan(0)
  for (const { source, destination } of redirects) {
    // ':id' stands for any old case-study id; 'loop' is one of them.
    const from = source.replace(':id', 'loop')
    const response = await request.get(from, { maxRedirects: 0 })
    expect(response.status(), from).toBe(308)
    expect(response.headers().location, from).toBe(destination)

    await page.goto(from)
    const landed = new URL(page.url())
    expect(landed.pathname + landed.hash, from).toBe(destination)
  }
})
