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
  workers: 2,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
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
