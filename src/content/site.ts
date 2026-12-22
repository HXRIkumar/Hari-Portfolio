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
  title: 'Hari K — AI Engineer · LLMs, agents and GenAI',
  description:
    'Hari K is an AI engineer in Chennai who builds LLM products that hold up in production: agents, retrieval and evals, and the backend underneath them. Open to full-time roles.',
  url: resolveSiteUrl(),
  locale: 'en_US',
  ogImageAlt: 'Hari K, AI Engineer. I build LLM products that hold up in production. Beside it, a 3D model of an AI system: server racks, a transformer and production servers.',
} as const

/** Document-route navigation. The immersive studio has its own menu and dock. */
export const navSections = [
  { id: 'work', label: 'Work', href: '/#work' },
  { id: 'stories', label: 'Stories', href: '/#stories' },
  { id: 'projects', label: 'All projects', href: '/work' },
  { id: 'contact', label: 'Contact', href: '/#contact' },
] as const

/** Web copy of the résumé: no phone number. */
export const RESUME_URL = '/Hari-K-Resume.pdf'

export type NavSection = (typeof navSections)[number]
