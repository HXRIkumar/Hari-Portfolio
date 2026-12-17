// Frame-rate harness for the home hero scene.
//   node scripts/perf/fps.mjs [http://localhost:3001] [seconds=6] [dpr=2] [storyProgress,...]
// Headless Chromium on the real GPU (ANGLE/Metal on macOS), MacBook-like 1440x900 @ DPR 2.
// Reports the GPU, average fps, p50/p95/p99 frame times and frames over 20 ms.
// It measures *this* machine: a faster GPU than a MacBook Air reads optimistic.
import { chromium } from '@playwright/test'

const base = process.argv[2] ?? 'http://localhost:3001'
const seconds = Number(process.argv[3] ?? 6)
const dpr = Number(process.argv[4] ?? 2)
const points = (process.argv[5] ?? '0').split(',').map(Number)

const browser = await chromium.launch({
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr })
await page.goto(base, { waitUntil: 'networkidle' })
await page.mouse.move(700, 420)
await page.mouse.move(760, 440)
await page.waitForSelector('.hero-stage[data-state="live"]', { timeout: 60000 })
await page.waitForTimeout(1500) // shader warm-up

for (const progress of points) {
  await page.evaluate((p) => {
    const story = document.querySelector('.story')
    const top = story.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, top + p * Math.max(0, story.offsetHeight - window.innerHeight))
  }, progress)
  await page.waitForTimeout(1800)
  const result = await page.evaluate(async (duration) => {
  const canvas = document.querySelector('.hero-stage canvas')
  const gl = canvas?.getContext('webgl2')
  const info = gl?.getExtension('WEBGL_debug_renderer_info')
  const renderer = info && gl ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown'
  const times = []
  let last = performance.now()
  const end = last + duration * 1000
  // Sweep the pointer so parallax, tokens and shaders all stay busy.
  let x = 0
  await new Promise((resolve) => {
    function frame(now) {
      times.push(now - last)
      last = now
      x += 0.02
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: 720 + Math.sin(x) * 500, clientY: 450 + Math.cos(x) * 200 }))
      if (now < end) requestAnimationFrame(frame)
      else resolve()
    }
    requestAnimationFrame(frame)
  })
  times.shift()
  const sorted = [...times].sort((a, b) => a - b)
  const pct = (p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))]
  return {
    renderer,
    canvas: canvas ? [canvas.width, canvas.height] : null,
    frames: times.length,
    avgFps: +(times.length / duration).toFixed(1),
    p50: +pct(0.5).toFixed(2),
    p95: +pct(0.95).toFixed(2),
    p99: +pct(0.99).toFixed(2),
    over20ms: times.filter((t) => t > 20).length,
  }
}, seconds)

  console.log(JSON.stringify({ dpr, progress, ...result }))
}

await browser.close()
