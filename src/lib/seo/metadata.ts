import type { Metadata } from 'next'
import { siteConfig } from '@/content/site'

/** The deployed commit on Vercel; unset in local builds. */
const imageVersion = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7)

interface PageMeta {
  /** Short page title, e.g. 'Work'. Leave it out on the home page to keep "Hari K, AI Engineer". */
  title?: string
  description: string
  /** Route path, e.g. '/work' or '/work/switchboard'. */
  path: string
}

// Use from every page: `export const metadata = pageMetadata({ title: 'Work', description, path: '/work' })`,
// or return it from generateMetadata on case studies with path `/work/${slug}`.
export function pageMetadata({ title, description, path }: PageMeta): Metadata {
  const url = path === '/' ? siteConfig.url : `${siteConfig.url}${path}`
  const fullTitle = title ? `${title}, ${siteConfig.name}` : siteConfig.title
  // A page's openGraph replaces the layout's, file-based share image included, so name the image here.
  // Next serves it with a one-year immutable cache, so each deployment asks for its own copy.
  const imagePath = /^\/work\/[^/]+$/.test(path) ? `${path}/opengraph-image` : '/opengraph-image'
  const image = {
    url: imageVersion ? `${imagePath}?v=${imageVersion}` : imagePath,
    width: 1200,
    height: 630,
    alt: fullTitle,
  }
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      title: fullTitle,
      description,
      siteName: siteConfig.title,
      locale: siteConfig.locale,
      images: [image],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [image] },
  }
}
