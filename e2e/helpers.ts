import { expect, type Page } from '@playwright/test'
import { projects } from '@/content/projects'
import { siteConfig } from '@/content/site'

/** Every page the site serves. Mirrors app/sitemap.ts. */
export const ROUTES = [
  '/',
  '/work',
  '/about',
  '/resume',
  '/work/switchboard',
  '/work/loopwise',
  '/work/agentproof',
  '/work/knowing-when-to-look',
  '/work/rootline',
  '/work/kist',
] as const

/** A URL that does not exist, to reach the styled 404. */
export const NOT_FOUND = '/this-page-does-not-exist'

/** Every route plus the 404, for checks that apply to anything a visitor can land on. */
export const PAGES = [...ROUTES, NOT_FOUND] as const

export const CASE_STUDIES = projects.map((p) => `/work/${p.slug}`)

/** The canonical origin the build writes into metadata, e.g. https://hxri.dev. */
export const SITE = siteConfig.url

/** A blob link on GitHub pinned to a full 40-character commit. */
export const PINNED_SOURCE = /^https:\/\/github\.com\/HXRIkumar\/[^/]+\/blob\/[0-9a-f]{40}\/\S+$/

/**
 * Phone numbers in the formats a résumé uses: "+91 98765 43210", "+1 (555) 123-4567",
 * a bare Indian mobile "98765 43210" or "9876543210".
 */
export const PHONE = [
  /\+\d{1,3}[\s.-]?\(?\d{2,5}\)?[\s.-]?\d{3,5}[\s.-]?\d{3,5}/,
  /\b[6-9]\d{4}[\s.-]?\d{5}\b/,
]

export type Theme = 'light' | 'dark'

/** Stores a theme choice before any page script runs, as a returning visitor would have. */
export async function storeTheme(page: Page, theme: Theme) {
  await page.addInitScript((t) => localStorage.setItem('theme', t), theme)
}

/**
 * Resolves once React has hydrated: the theme toggle swaps its neutral server label
 * for "Switch to <theme> theme" only on the client.
 */
export async function hydrated(page: Page) {
  await expect(page.getByRole('button', { name: /^Switch to (dark|light) theme$/ })).toBeVisible()
}

/** Waits for web fonts and two animation frames, so effects started on fonts.ready have run. */
export async function settled(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  })
}

/** Maps an absolute link on the canonical origin to a local path; other URLs pass through. */
export function localPath(href: string) {
  return href.startsWith(SITE) ? href.slice(SITE.length) || '/' : href
}
