import type { NextConfig } from 'next'
import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
      // The 3D studio room was replaced by the AI scene on the home page.
      { source: '/workspace', destination: '/', permanent: false },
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
