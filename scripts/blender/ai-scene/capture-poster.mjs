// Capture the hero poster from the real runtime (so poster == first WebGL frame).
//   1. npm run build && npx next start -p 3001
//   2. node scripts/blender/ai-scene/capture-poster.mjs [http://localhost:3001] [v1]
// Writes public/posters/ai-scene-<v>.webp (1600x900) and -sm.webp (640x360), with alpha.
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3001'
const version = process.argv[3] ?? 'v1'
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1700, height: 1100 }, deviceScaleFactor: 1 })
page.on('console', (m) => m.type() === 'error' && console.error('[page]', m.text()))
await page.goto(`${base}/dev/ai-poster`)
await page.waitForSelector('#poster-stage[data-ready="true"]', { timeout: 60000 })
await page.waitForTimeout(800)
const png = await page.locator('#poster-stage').screenshot({ omitBackground: true, type: 'png' })
await browser.close()

const out = `public/posters/ai-scene-${version}`
await sharp(png).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(`${out}.webp`)
await sharp(png).resize(640, 360).webp({ quality: 80, alphaQuality: 82, effort: 6 }).toFile(`${out}-sm.webp`)
await sharp(png).toFile(`assets/ai-scene/poster-${version}.png`)
// Share-card source for app/opengraph-image.tsx (satori needs PNG).
await sharp(png).resize(960, 540).png({ compressionLevel: 9, palette: false }).toFile(`public/posters/ai-scene-share-${version}.png`)
console.log('poster written', `${out}.webp`, `${out}-sm.webp`)
