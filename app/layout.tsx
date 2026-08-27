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
import { Providers } from '@/components/providers/Providers'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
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
  themeColor: '#0b0b0c',
  colorScheme: 'dark',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">
        <JsonLd data={personJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <Providers>
          <SkipLinks />
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </Providers>
        {/* Analytics — Vercel beacons are no-ops off Vercel; Clarity loads only
            when NEXT_PUBLIC_CLARITY_ID is set. All load after interactive. */}
        <Analytics />
        <SpeedInsights />
        <Clarity />
      </body>
    </html>
  )
}
