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
      { source: '/resume', destination: '/Hari-K-Resume.pdf', permanent: false },
    ]
  },
}

export default withBundleAnalyzer(nextConfig)
