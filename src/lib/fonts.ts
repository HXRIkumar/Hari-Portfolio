import localFont from 'next/font/local'
import { Instrument_Sans, JetBrains_Mono } from 'next/font/google'

/**
 * Display: Bricolage Grotesque (OFL), cut down to the one width the site uses
 * (wdth 87, opsz 60, weights 500 to 700; basic Latin): 131 KB as served by Google, under 40 KB here.
 */
const display = localFont({
  src: '../fonts/bricolage-grotesque-narrow.woff2',
  weight: '500 700',
  variable: '--font-bricolage',
  display: 'swap',
  adjustFontFallback: 'Arial',
})

/** Text and UI: Instrument Sans (OFL). */
const text = Instrument_Sans({ subsets: ['latin'], variable: '--font-instrument', display: 'swap' })

/** Code, repositories and file names only: JetBrains Mono (OFL), with slashed zeros (globals.css). */
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap', preload: false })

/** Combined className for <html>; exposes --font-display, --font-sans and --font-mono. */
export const fontVariables = `${display.variable} ${text.variable} ${mono.variable}`
