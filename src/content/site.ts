/** Site-wide configuration: identity, nav, and the canonical URL. */

/**
 * Canonical absolute site URL, resolved at build time. Priority:
 *   1. NEXT_PUBLIC_SITE_URL — set this in Vercel to the real/custom domain.
 *   2. VERCEL_PROJECT_PRODUCTION_URL — Vercel's production domain, so canonical /
 *      sitemap / robots / OG stay correct even if the var above is forgotten.
 *   3. localhost — local dev.
 * Every consumer of `siteConfig.url` is server/build-time (metadata, sitemap,
 * robots, OG, JSON-LD, layout) — safe to read the non-public VERCEL_* env here.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  // Production build on Vercel: use the stable production domain for canonicals.
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  // Preview/other Vercel builds: use the per-deploy URL.
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

export const siteConfig = {
  name: 'Hari K',
  title: 'Hari K — AI & Forward Deployed Engineer',
  description:
    'Hari K ships LLM features and customer integrations to production: agents with evals, data pipelines and rollback-safe releases. Case studies from Xeno, TalbotIQ, Apollo Tyres and more.',
  url: resolveSiteUrl(),
  locale: 'en_US',
  ogImageAlt: 'Hari K — AI & Forward Deployed Engineer. A 3D diorama of GPU racks, a transformer model and production servers.',
} as const

/** Document-route navigation. The immersive studio has its own menu and dock. */
export const navSections = [
  { id: 'work', label: 'Work', href: '/#work' },
  { id: 'open-source', label: 'Open source', href: '/#open-source' },
  { id: 'contact', label: 'Contact', href: '/#contact' },
  { id: 'projects', label: 'All projects', href: '/work' },
] as const

export type NavSection = (typeof navSections)[number]
