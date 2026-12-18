import { defineConfig, devices } from '@playwright/test'

/**
 * E2E config. Tests run against a PRODUCTION server (`next start`), never `next dev`
 * — redirects, static generation and the real chunk graph are what we care about,
 * and the dev overlay injects console noise the console-error assertions would trip on.
 *
 * Port 3100, not 3000: port 3000 belongs to another local project (see CLAUDE.md).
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
  // Capped locally too: the cinematic specs each mount a WebGL scene, and more
  // concurrent GPU contexts than this starves their rAF loop into false timeouts.
  workers: 2,
  reporter: process.env.CI ? [['github'], ['list']] : [['list']],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    // GitHub runners have no GPU. Without an explicit software rasteriser,
    // `canvas.getContext('webgl2')` can return null there, which would send the
    // cinematic specs down the FALLBACK path and fail them for the wrong reason.
    // Locally this is left alone so the tests run on the real GPU.
    launchOptions: process.env.CI
      ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
      : {},
    // The 3D path requires a desktop-width viewport: useCanRender3D sends
    // anything under 768px with a coarse pointer to the flat fallback.
    viewport: { width: 1440, height: 900 },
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
