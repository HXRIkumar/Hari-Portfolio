// Screenshot the scroll story at given progress points (visual QA).
//   node scripts/perf/story-shots.mjs <outDir> [http://localhost:3001] [0,0.25,0.5,...]
import { chromium } from '@playwright/test'

const out = process.argv[2] ?? '.'
const base = process.argv[3] ?? 'http://localhost:3001'
const points = (process.argv[4] ?? '0,0.12,0.25,0.4,0.47,0.54,0.6,0.67,0.73,0.89,1').split(',').map(Number)

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: Number(process.env.VW ?? 1440), height: Number(process.env.VH ?? 900) }, deviceScaleFactor: 1 })
page.on('pageerror', (e) => console.error('[pageerror]', e.message))
page.on('console', (m) => m.type() === 'error' && console.error('[console]', m.text()))
await page.goto(base, { waitUntil: 'networkidle' })
await page.mouse.move(720, 450)
await page.waitForSelector('.hero-stage[data-state="live"]', { timeout: 60000 })
await page.waitForTimeout(3500)
for (const p of points) {
  await page.evaluate((progress) => {
    const story = document.querySelector('.story')
    const top = story.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, top + progress * (story.offsetHeight - window.innerHeight))
  }, p)
  await page.waitForTimeout(2200)
  await page.screenshot({ path: `${out}/story-${String(p).replace('.', '_')}.png` })
  console.log('shot', p)
}
await browser.close()
