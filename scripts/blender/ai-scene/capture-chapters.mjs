// Capture one still per story chapter from the live runtime (for phones, which get
// the story as a swipeable row of cards instead of the 3D scroll).
//   node scripts/blender/ai-scene/capture-chapters.mjs [http://localhost:3001] [v3]
// Writes public/posters/chapters/<id>-<v>.webp (800 px wide).
import fs from 'node:fs'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3001'
const version = process.argv[3] ?? 'v3'
// progress → crop side: the story frames each subject left or right of its caption.
const CHAPTERS = [
  { id: 'work', p: 0.1975, side: 'left' },
  { id: 'skills', p: 0.56, side: 'right' },
  { id: 'build', p: 0.74, side: 'right' },
  { id: 'oss', p: 0.855, side: 'right' },
  { id: 'production', p: 0.935, side: 'right' },
]
const W = 1440
const H = 900
const CROP = 1040

fs.mkdirSync('public/posters/chapters', { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
await page.goto(base, { waitUntil: 'networkidle' })
await page.addStyleTag({ content: '.story__hero,.story__beats,.story__rail,.story__skip,header,.scene-tip{display:none!important}' })
await page.mouse.move(W / 2, H / 2)
await page.waitForSelector('.hero-stage[data-state="live"]', { timeout: 60000 })
await page.waitForTimeout(3000)
for (const chapter of CHAPTERS) {
  await page.evaluate((progress) => {
    const story = document.querySelector('.story')
    const top = story.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, top + progress * (story.offsetHeight - window.innerHeight))
  }, chapter.p)
  await page.waitForTimeout(2600)
  const png = await page.screenshot()
  const left = chapter.side === 'left' ? 0 : W - CROP
  await sharp(png).extract({ left, top: 0, width: CROP, height: H }).resize(800)
    .webp({ quality: 80, effort: 6 }).toFile(`public/posters/chapters/${chapter.id}-${version}.webp`)
  console.log('chapter', chapter.id)
}
await browser.close()
