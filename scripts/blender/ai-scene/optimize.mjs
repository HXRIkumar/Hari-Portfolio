// Compress the Blender export for the web.
//   node scripts/blender/ai-scene/optimize.mjs [assets/ai-scene/build] [v1]
// - baked.png  -> public/models/ai/ai-scene-bake-<v>.webp   (2048², WebP q88)
// - ai-scene-source.glb -> public/models/ai/ai-scene-<v>.glb (meshopt + quantization)
// The runtime renders the bake unlit, so the GLB carries no textures.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const src = process.argv[2] ?? 'assets/ai-scene/build'
const version = process.argv[3] ?? 'v1'
const outDir = 'public/models/ai'
fs.mkdirSync(outDir, { recursive: true })

const bakeOut = path.join(outDir, `ai-scene-bake-${version}.webp`)
await sharp(path.join(src, 'baked.png'))
  .resize(2048, 2048, { kernel: 'lanczos3' })
  .webp({ quality: 88, effort: 6, smartSubsample: true })
  .toFile(bakeOut)

// The project sleds have their own denser atlas (seen in close-up).
if (fs.existsSync(path.join(src, 'baked-sleds.png'))) {
  await sharp(path.join(src, 'baked-sleds.png'))
    .webp({ quality: 88, effort: 6, smartSubsample: true })
    .toFile(path.join(outDir, `ai-scene-sleds-${version}.webp`))
}

const glbOut = path.join(outDir, `ai-scene-${version}.glb`)
execFileSync('npx', ['-y', '@gltf-transform/cli@4.4.0', 'meshopt', path.join(src, 'ai-scene-source.glb'), glbOut,
  '--level', 'medium'], { stdio: 'inherit' })

const kib = (file) => `${(fs.statSync(file).size / 1024).toFixed(0)} KiB`
console.log(`bake ${kib(bakeOut)} · glb ${kib(glbOut)}`)
