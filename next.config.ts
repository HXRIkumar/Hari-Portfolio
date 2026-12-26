import type { NextConfig } from 'next'
import bundleAnalyzer from '@next/bundle-analyzer'

const withBundleAnalyzer = bundleAnalyzer({ enabled: process.env.ANALYZE === 'true' })

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
  // the site is one plain page in public/proto/d. beforeFiles, so it comes ahead of the older home page in app/
  async rewrites() {
    return { beforeFiles: [{ source: '/', destination: '/proto/d/index.html' }], afterFiles: [], fallback: [] }
  },
  // everything the earlier sites linked to opens the matching part of the page
  async redirects() {
    return [
      { source: '/proto/d', destination: '/' },
      { source: '/work/:path*', destination: '/#work' },
      { source: '/projects', destination: '/#work' },
      { source: '/case-studies/:id(xeno|talbotiq|apollo-tyres)', destination: '/#experience' },
      { source: '/case-studies/:path*', destination: '/#work' },
      { source: '/about', destination: '/#about' },
      { source: '/experience', destination: '/#experience' },
      { source: '/contact', destination: '/#contact' },
      { source: '/resume', destination: '/Hari-K-Resume.pdf' },
      ...['/research', '/os', '/workspace', '/demo/:path*', '/llms.txt'].map((source) => ({ source, destination: '/' })),
    ].map((redirect) => ({ ...redirect, permanent: false }))
  },
}

export default withBundleAnalyzer(nextConfig)
