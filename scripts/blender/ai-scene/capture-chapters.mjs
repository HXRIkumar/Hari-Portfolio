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
  { id: 'work', p: 0.168, side: 'left' },
  { id: 'skills', p: 0.485, side: 'right' },
  { id: 'build', p: 0.65, side: 'right' },
  { id: 'oss', p: 0.795, side: 'right' },
  { id: 'production', p: 0.915, side: 'right' },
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
await page.close()

// Full-stage stills with alpha, framed exactly like the live scene: they stand in for it
// while it loads and wherever WebGL is not used (ScrollStory, CHAPTER_STILLS).
for (const [shape, width, height, out] of [['wide', 1440, 810, 1600], ['tall', 428, 800, 856]]) {
  const stage = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 })
  await stage.goto(base, { waitUntil: 'networkidle' })
  await stage.addStyleTag({ content: `html,body,.story,.story__sticky{background:transparent!important}
    .story__hero,.story__beats,.story__rail,.story__skip,.story__chapters,.story__frame,header,.scene-tip{display:none!important}
    body *{backdrop-filter:none!important}` })
  await stage.mouse.move(width / 2, height / 2)
  await stage.waitForSelector('.hero-stage[data-state="live"]', { timeout: 60000 })
  for (const chapter of CHAPTERS) {
    await stage.evaluate((progress) => {
      const story = document.querySelector('.story')
      const top = story.getBoundingClientRect().top + window.scrollY
      window.scrollTo({ top: top + progress * (story.offsetHeight - window.innerHeight), behavior: 'instant' })
    }, chapter.p)
    await stage.waitForTimeout(3000)
    const png = await stage.screenshot({ omitBackground: true })
    await sharp(png).resize(out).webp({ quality: 74, alphaQuality: 80, effort: 6 })
      .toFile(`public/posters/chapters/${chapter.id}-${shape}-${version}.webp`)
    console.log(shape, chapter.id)
  }
  await stage.close()
}
await browser.close()
