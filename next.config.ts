import type { NextConfig } from 'next'
import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ]
  },
  async redirects() {
    const oldProjects = [
      'pulsepoll',
      'retailiq',
      'leadscout',
      'talentgraph-ai',
      'contentops-n8n',
      'aura-agentic-preprocessor',
    ]
    return [
      { source: '/case-studies/switchboard', destination: '/work/switchboard' },
      { source: '/case-studies/checkmate', destination: '/work' },
      { source: '/case-studies/:id', destination: '/about' },
      { source: '/work/loop-ai-marketing-copilot', destination: '/work/loopwise' },
      ...oldProjects.map((slug) => ({ source: `/work/${slug}`, destination: '/work' })),
      { source: '/research', destination: '/' },
      { source: '/experience', destination: '/about' },
      { source: '/contact', destination: '/#contact' },
      { source: '/os', destination: '/' },
      { source: '/workspace', destination: '/' },
      { source: '/demo/contentops', destination: '/' },
    ].map((redirect) => ({ ...redirect, permanent: true }))
  },
}

export default withBundleAnalyzer(nextConfig)
