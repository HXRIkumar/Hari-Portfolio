import { defineConfig, devices } from '@playwright/test'
import base from './playwright.config'

/** Focused Safari-engine check for the home story and the DOM desktop, on the same production build. */
export default defineConfig({
  ...base,
  testMatch: ['**/home.spec.ts', '**/studio.spec.ts', '**/studio-v5.spec.ts', '**/studio-entry.spec.ts', '**/studio-contact.spec.ts', '**/v6-contact.spec.ts', '**/v6-desktop.spec.ts'],
  fullyParallel: false,
  workers: 1,
  projects: [
    {
      name: 'webkit',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1440, height: 900 },
        launchOptions: {},
      },
    },
  ],
})
