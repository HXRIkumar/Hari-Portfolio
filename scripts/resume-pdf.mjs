// Prints /resume to an A4 PDF.
// Usage: BASE_URL=http://localhost:3100 node scripts/resume-pdf.mjs [out.pdf]
// The default output is public/Hari-K-Resume.pdf. Fails if the page spills onto a second sheet.
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { chromium } from '@playwright/test'

const base = (process.env.BASE_URL || 'http://localhost:3100').replace(/\/$/, '')
const out = resolve(process.argv[2] || 'public/Hari-K-Resume.pdf')
const title = 'Hari K, AI Engineer, Résumé'

const browser = await chromium.launch()
try {
  const context = await browser.newContext({ colorScheme: 'light' })
  await context.addInitScript(() => {
    try {
      localStorage.setItem('theme', 'light')
    } catch {}
  })
  const page = await context.newPage()
  const res = await page.goto(`${base}/resume`, { waitUntil: 'networkidle' })
  if (!res || !res.ok()) throw new Error(`${base}/resume returned ${res ? res.status() : 'no response'}`)

  await page.emulateMedia({ media: 'print', colorScheme: 'light' })
  // The dev server's overlay is not part of the page.
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
  // Chromium writes document.title into the PDF's Title field.
  await page.evaluate(async (t) => {
    document.title = t
    await document.fonts.ready
  }, title)

  const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, tagged: true })
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length
  if (pages !== 1) {
    console.error(`resume-pdf: expected 1 page, got ${pages}. Nothing written.`)
    process.exitCode = 1
  } else {
    await mkdir(dirname(out), { recursive: true })
    await writeFile(out, pdf)
    console.log(`resume-pdf: wrote ${out} (1 page, ${Math.round(pdf.length / 1024)} KB)`)
  }
} finally {
  await browser.close()
}
