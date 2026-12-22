import { defineConfig, devices } from '@playwright/test'

/**
 * E2E config. Tests run against a PRODUCTION server (`next start`), never `next dev`:
 * redirects, static generation and real 404s are what we care about.
 *
 * Port 3100, not 3000, so a dev server on 3000 can keep running.
 *
 * `npm run build` must have run first. `npm run test:e2e` chains both.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100) // E2E_PORT: when something else holds 3100
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      // iPhone 14 Plus size, touch and user agent, in Chromium: CI installs one browser.
      // Only the specs where the phone layout or a coarse pointer changes behaviour.
      name: 'phone',
      use: { ...devices['iPhone 14 Plus'], browserName: 'chromium' },
      testMatch: /(navigation|theme|a11y|hero)\.spec\.ts/,
    },
  ],
  webServer: {
    command: `npx next start --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
})
