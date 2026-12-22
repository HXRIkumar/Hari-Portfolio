import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { Clarity } from '@/components/analytics/Clarity'
import { siteConfig } from '@/content/site'
import { mono, sans } from '@/lib/fonts'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: siteConfig.title, template: `%s | ${siteConfig.name}` },
  description: siteConfig.description,
}

export default function RootLayout({ children }: { children: ReactNode }) {
  // Vercel telemetry only runs on the production deployment.
  const enableVercelTelemetry =
    process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production'

  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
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
