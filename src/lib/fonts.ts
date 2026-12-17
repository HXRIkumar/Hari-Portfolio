import localFont from 'next/font/local'
import { GeistSans } from 'geist/font/sans'

/**
 * Display face — Satoshi (Fontshare), self-hosted.
 * LICENSE NOTE: the bundled Satoshi weights are under Fontshare's free license
 * (personal + limited commercial). Confirm/replace the license before any broad
 * commercial deployment. See CLAUDE.md › Fonts.
 */
export const satoshi = localFont({
  src: [
    { path: '../fonts/Satoshi-400.woff2', weight: '400', style: 'normal' },
    { path: '../fonts/Satoshi-500.woff2', weight: '500', style: 'normal' },
    { path: '../fonts/Satoshi-700.woff2', weight: '700', style: 'normal' },
    { path: '../fonts/Satoshi-900.woff2', weight: '900', style: 'normal' },
  ],
  variable: '--font-satoshi',
  display: 'swap',
  preload: false,
  fallback: ['ui-sans-serif', 'system-ui', 'sans-serif'],
})

/** UI / body face — Geist Sans (auto self-hosted by the `geist` package). */
export const geistSans = GeistSans

/** System / mono voice — Geist Mono. */
export const geistMono = localFont({
  src: '../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2',
  variable: '--font-geist-mono',
  weight: '100 900',
  display: 'swap',
  preload: false,
})

/** Combined className for <html>; exposes --font-display, --font-sans, --font-mono. */
export const fontVariables = `${satoshi.variable} ${geistSans.variable} ${geistMono.variable}`
