import type { Metadata } from 'next'
import { siteConfig } from '@/content/site'

interface PageMetaInput {
  title?: string
  description?: string
  /** path beginning with '/' for canonical + OG url */
  path?: string
  ogImage?: string
}

/** Build per-route Metadata with canonical, OG, and Twitter cards. */
export function buildMetadata({
  title,
  description,
  path = '/',
  ogImage,
}: PageMetaInput = {}): Metadata {
  const url = new URL(path, siteConfig.url).toString()
  const desc = description ?? siteConfig.description
  const resolvedTitle = title ?? siteConfig.title
  const images = ogImage ? [{ url: ogImage, alt: siteConfig.ogImageAlt }] : undefined

  return {
    title: resolvedTitle,
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      title: resolvedTitle,
      description: desc,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      ...(images ? { images } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: desc,
      ...(images ? { images } : {}),
    },
  }
}
