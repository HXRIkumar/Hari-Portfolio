import sharp from 'sharp'
// Runtime capture of the editable Blender scene. Compression only; preserve v2.
const revision = process.argv[2] ?? 'v3'
if (!/^v\d+$/.test(revision)) throw new Error('Expected a revision such as v3')
await sharp(`assets/studio/office-poster-${revision}.png`).webp({ quality: 92 }).toFile(`public/posters/office-${revision}.webp`)
await sharp(`assets/studio/office-poster-${revision}.png`).resize({ width: 800 }).webp({ quality: 90 }).toFile(`public/posters/office-small-${revision}.webp`)
console.log('Studio posters compressed.')
