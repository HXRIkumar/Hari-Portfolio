import type { Metadata, Viewport } from 'next'
import './globals.css'
import { fontVariables } from '@/lib/fonts'
import { siteConfig } from '@/content/site'
import { buildMetadata } from '@/lib/seo/metadata'
import { JsonLd } from '@/components/seo/JsonLd'
import { personJsonLd, websiteJsonLd } from '@/lib/seo/jsonld'
import { SkipLinks } from '@/components/chrome/SkipLinks'
import { SiteHeader } from '@/components/chrome/SiteHeader'
import { SiteFooter } from '@/components/chrome/SiteFooter'
import { RouteChrome } from '@/components/chrome/RouteChrome'
import { Providers } from '@/components/providers/Providers'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { PALETTE_SCRIPT, PALETTES } from '@/lib/palettes'
import { Clarity } from '@/components/analytics/Clarity'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  ...buildMetadata(),
  title: {
    default: siteConfig.title,
    template: `%s — ${siteConfig.name}`,
  },
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
}

export const viewport: Viewport = {
  themeColor: PALETTES[0].themeColor,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  // Platform endpoints are not available to `next start` or another host. Keep
  // previews untracked too; enabling collection is a production-only choice.
  const enableVercelTelemetry =
    process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production'

  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETTE_SCRIPT }} />
      </head>
      <body className="min-h-dvh antialiased">
        <JsonLd data={personJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <Providers>
          <SkipLinks />
          <RouteChrome><SiteHeader /></RouteChrome>
          <main id="main" tabIndex={-1}>{children}</main>
          <RouteChrome><SiteFooter /></RouteChrome>
        </Providers>
        {/* Clarity remains independently opt-in through NEXT_PUBLIC_CLARITY_ID. */}
        {enableVercelTelemetry ? <><Analytics /><SpeedInsights /></> : null}
        <Clarity />
      </body>
    </html>
  )
}
