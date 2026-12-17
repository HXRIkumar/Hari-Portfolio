#!/usr/bin/env node
/** Read-only local artifact gate. Never downloads, decodes on GPU, writes or deploys. */
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectStudioAssets } from './studio-assets.mjs'

if (process.argv.includes('--help')) {
  console.log('node scripts/release/check-studio-assets.mjs [--json]\n\nInspect the room, ground shadow and both posters selected by current studio source.\nChecks transfer/texture/geometry budgets, GLB ranges, image headers, local embedded\nresources and poster descriptors. No files are modified and no network is used.\nCold-load fallback behavior and image decode quality require the browser suite.')
  process.exit(0)
}
if (process.argv.slice(2).some((argument) => argument !== '--json')) {
  console.error('Unknown option. Use --help.')
  process.exit(2)
}
try {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
  const report = inspectStudioAssets(root)
  if (process.argv.includes('--json')) console.log(JSON.stringify(report, null, 2))
  else {
    for (const asset of ['room', 'shadow', 'poster', 'smallPoster']) {
      const value = report[asset]
      const detail = asset === 'room' ? `${value.triangles.toLocaleString('en-US')} triangles, ${value.primitives} primitives` : `${value.width}×${value.height}`
      console.log(`PASS  ${report.selected[asset]} — ${value.bytes.toLocaleString('en-US')} bytes; ${detail}`)
    }
    console.log('PASS  Studio artifact budgets and structural integrity. Browser decode, cold fallback and perceived quality remain separate gates.')
  }
} catch (error) {
  console.error(`FAIL  Studio artifact gate: ${error.message}`)
  process.exitCode = 1
}
