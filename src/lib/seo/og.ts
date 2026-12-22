import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Share images are 1200 x 630 in the light palette from app/globals.css (next/og cannot read CSS variables). */
export const ogSize = { width: 1200, height: 630 }

export const ogColors = {
  canvas: '#f6f3ec',
  ink: '#1a1815',
  inkSoft: '#5a554c',
  line: '#d8d1c3',
  accent: '#b8321a',
} as const

/** Schibsted Grotesk 400 and 600 as woff: next/og cannot read the site's woff2. */
export async function ogFonts() {
  const dir = join(process.cwd(), 'src/assets/og')
  const [regular, semibold] = await Promise.all([
    readFile(join(dir, 'schibsted-grotesk-latin-400-normal.woff')),
    readFile(join(dir, 'schibsted-grotesk-latin-600-normal.woff')),
  ])
  return [
    { name: 'Schibsted Grotesk', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Schibsted Grotesk', data: semibold, weight: 600 as const, style: 'normal' as const },
  ]
}
