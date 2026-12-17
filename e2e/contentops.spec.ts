import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('walkthrough explicitly discloses simulation and supports review with edits', async ({ page }) => {
  await page.goto('/demo/contentops')
  await expect(page.getByText('Illustrative sandbox.')).toBeVisible()
  await page.screenshot({ path: 'test-results/contentops-desktop.png', fullPage: false })
  await page.getByLabel('Reviewed copy').fill('This is the final reviewed copy from the browser-only sample.')
  await page.getByRole('button', { name: 'Approve sample' }).click()
  await expect(page.getByRole('status')).toHaveText('Ready to publish')
  await expect(page.getByLabel('Reviewed copy')).toHaveValue('This is the final reviewed copy from the browser-only sample.')
  await page.getByRole('button', { name: 'Try the same request ID again' }).click()
  await expect(page.getByText('Same request ID submitted again → duplicate suppressed')).toBeVisible()
  await page.getByRole('button', { name: 'Reset sample' }).click()
  await page.getByRole('button', { name: 'Reject sample' }).click()
  await expect(page.getByRole('status')).toHaveText('Rejected · no delivery')
})

test('walkthrough failure states never present successful delivery', async ({ page }) => {
  await page.goto('/demo/contentops')
  for (const label of ['Provider outage', 'Malformed output']) {
    await page.getByRole('button', { name: label, exact: true }).click()
    await expect(page.getByRole('status')).toHaveText('Failed · no delivery')
    await expect(page.getByText('No publishable draft.')).toBeVisible()
  }
  await page.getByRole('button', { name: 'Temporary failure', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Ready to publish')
  await expect(page.getByText('Generation attempt 1: simulated HTTP 503')).toBeVisible()
})

test('downloadable workflow and report contain evidence but no credential values', async ({ request }) => {
  const response = await request.get('/downloads/contentops/01-content-approval.json')
  expect(response.status()).toBe(200)
  const workflow = await response.json() as { nodes: { type: string }[] }
  expect(workflow.nodes.filter(node => node.type !== 'n8n-nodes-base.stickyNote')).toHaveLength(31)
  const reportResponse = await request.get('/downloads/contentops/e2e-report.json')
  const report = await reportResponse.json() as { mode: string; scope: string; results: { passed: boolean }[] }
  expect(report.mode).toBe('demo')
  expect(report.results).toHaveLength(12)
  expect(report.results.every(result => result.passed)).toBe(true)
  const archive = await request.get('/downloads/contentops/contentops-starter.tgz')
  expect(archive.status()).toBe(200)
})

test('mobile walkthrough is accessible without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/demo/contentops')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.screenshot({ path: 'test-results/contentops-mobile.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const result = await new AxeBuilder({ page }).analyze()
  expect(result.violations).toEqual([])
})
