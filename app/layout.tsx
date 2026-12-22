import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Clarity } from '@/components/analytics/Clarity'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { siteConfig } from '@/content/site'
import { mono, sans } from '@/lib/fonts'
import { THEME_COLOR, THEME_SCRIPT } from '@/lib/theme'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.title, template: `%s, ${siteConfig.name}` },
  description: siteConfig.description,
}

// Light is the default theme; the head script swaps both values for a stored dark choice.
export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: THEME_COLOR.light,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  // Vercel telemetry only runs on the production deployment.
  const enableVercelTelemetry =
    process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production'

  return (
    // The head script may change data-theme before hydration, hence suppressHydrationWarning.
    <html lang="en" data-theme="light" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
        {enableVercelTelemetry ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
        <Clarity />
      </body>
    </html>
  )
}
