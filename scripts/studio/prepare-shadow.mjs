import sharp from 'sharp'

// Feather the shadow catcher's distant edges into the infinite browser floor.
// Only alpha changes; the furniture contact pattern comes from the Blender render.
const revision = process.argv[2] ?? 'v2'
if (!/^v\d+$/.test(revision)) throw new Error('Expected a version such as v4')
const { data, info } = await sharp(`assets/studio/ground-shadow-${revision}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t) }
for (let y = 0; y < info.height; y++) {
  for (let x = 0; x < info.width; x++) {
    const edge = Math.min(x / info.width, 1 - x / info.width, y / info.height, 1 - y / info.height)
    const index = (y * info.width + x) * 4 + 3
    data[index] = Math.round(data[index] * smooth(edge / 0.18) * 0.72)
  }
}
await sharp(data, { raw: info }).webp({ quality: 94, alphaQuality: 100 }).toFile(`public/models/studio/ground-shadow-${revision}.webp`)
console.log('Blender ground shadow prepared.')
