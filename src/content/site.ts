/** Site-wide configuration: identity and the canonical URL. */

/**
 * Canonical absolute site URL, resolved at build time. Priority:
 *   1. NEXT_PUBLIC_SITE_URL, set in Vercel to the real domain.
 *   2. VERCEL_PROJECT_PRODUCTION_URL, Vercel's production domain.
 *   3. VERCEL_URL, the per-deploy URL on previews.
 *   4. localhost for local builds.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

export const siteConfig = {
  name: 'Hari K',
  title: 'Hari K, AI Engineer',
  description:
    'Hari K is an AI engineer in Chennai. He builds LLM agents and the evals that check them.',
  url: resolveSiteUrl(),
} as const
