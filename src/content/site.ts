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
  title: 'Hari K — Agentic AI Developer',
  description:
    'Hari K builds agentic AI systems that reason, stay grounded, and ship — LLM orchestration with LangGraph, grounded generation, and human-in-the-loop safety.',
  url: resolveSiteUrl(),
  locale: 'en_US',
  ogImageAlt: 'Hari K — Agentic AI Developer',
} as const

/** Site navigation — the "OS menubar". About + Work live inside the laptop
 *  browser (and Work as a crawlable route); Contact is the terminal closing beat. */
export const navSections = [
  { id: 'about', label: 'About', href: '/' },
  { id: 'work', label: 'Work', href: '/work' },
  { id: 'contact', label: 'Contact', href: '/contact' },
] as const

export type NavSection = (typeof navSections)[number]
