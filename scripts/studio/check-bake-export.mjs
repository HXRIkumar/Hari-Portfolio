// Assert decoded pixels, not PNG compression bytes, match the actual bake.
import fs from 'node:fs/promises'
import sharp from 'sharp'
const [model, texture] = process.argv.slice(2)
if (!model || !texture) throw new Error('Usage: node scripts/studio/check-bake-export.mjs source.glb bake.png')
const data = await fs.readFile(model)
const size = data.readUInt32LE(12)
const gltf = JSON.parse(data.subarray(20, 20 + size))
const view = gltf.bufferViews[gltf.images[0].bufferView]
const offset = 28 + size + (view.byteOffset ?? 0)
const a = await sharp(data.subarray(offset, offset + view.byteLength)).removeAlpha().raw().toBuffer()
const b = await sharp(texture).removeAlpha().raw().toBuffer()
if (a.length !== b.length) throw new Error('Exported atlas dimensions do not match')
let difference = 0
for (let i = 0; i < a.length; i++) difference += Math.abs(a[i] - b[i])
const mean = difference / a.length
console.log({ meanPixelDifference: mean, pass: mean < 0.1 })
if (mean >= 0.1) process.exitCode = 1
