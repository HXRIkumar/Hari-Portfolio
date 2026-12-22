import localFont from 'next/font/local'

/** Schibsted Grotesk, variable 400 to 900: every heading and all body text. */
export const sans = localFont({
  src: '../fonts/schibsted-grotesk-latin-wght-normal.woff2',
  weight: '400 900',
  style: 'normal',
  display: 'swap',
  variable: '--font-sans',
  adjustFontFallback: 'Arial',
})

/** Geist Mono 400: metadata, source paths and small labels only. */
export const mono = localFont({
  src: '../fonts/geist-mono-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  variable: '--font-mono',
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
})
