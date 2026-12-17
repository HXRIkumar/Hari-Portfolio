import type { NextConfig } from 'next'
import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Inline the (small) Tailwind CSS into the HTML: no render-blocking stylesheet
  // request before the hero can paint on slow mobile networks.
  experimental: { inlineCss: false },
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async redirects() {
    return [
      { source: '/research', destination: '/', permanent: true },
      // Experience was merged into the Journey timeline on the home page.
      { source: '/experience', destination: '/', permanent: true },
      // Résumé download now lives in Contact.
      { source: '/resume', destination: '/contact', permanent: true },
    ]
  },
  async headers() {
    const immutable = [
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
    ]
    return [
      { source: '/models/:path*', headers: immutable },
      { source: '/posters/:path*', headers: immutable },
    ]
  },
}

export default withBundleAnalyzer(nextConfig)
