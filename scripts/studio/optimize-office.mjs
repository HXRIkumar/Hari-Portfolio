// Compress the Blender-generated lighting atlas, preserving all mesh geometry.
import fs from 'node:fs/promises'
import sharp from 'sharp'

const source = process.argv[2] ?? 'assets/studio/office-source.glb'
const target = process.argv[3] ?? 'public/models/studio/hari-office.glb'
const data = await fs.readFile(source)
const jsonLength = data.readUInt32LE(12)
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString())
let binary = data.subarray(28 + jsonLength)
for (const [index, image] of gltf.images.entries()) {
  if (image.mimeType !== 'image/png') continue
  const view = gltf.bufferViews[image.bufferView]
  const start = view.byteOffset ?? 0
  const end = start + view.byteLength
  const paddedEnd = Math.ceil(end / 4) * 4
  const webp = await sharp(binary.subarray(start, end)).webp({ quality: 92 }).toBuffer()
  const paddedImage = Buffer.alloc(Math.ceil(webp.length / 4) * 4)
  webp.copy(paddedImage)
  binary = Buffer.concat([binary.subarray(0, start), paddedImage, binary.subarray(paddedEnd)])
  const delta = paddedImage.length - (paddedEnd - start)
  for (const other of gltf.bufferViews) if ((other.byteOffset ?? 0) >= paddedEnd) other.byteOffset += delta
  view.byteLength = webp.length
  image.mimeType = 'image/webp'
  for (const texture of gltf.textures) {
    if (texture.source !== index) continue
    texture.extensions = { ...texture.extensions, EXT_texture_webp: { source: index } }
    delete texture.source
  }
}
gltf.extensionsUsed = [...new Set([...gltf.extensionsUsed ?? [], 'EXT_texture_webp'])]
gltf.extensionsRequired = [...new Set([...gltf.extensionsRequired ?? [], 'EXT_texture_webp'])]
gltf.buffers[0].byteLength = binary.length
const json = Buffer.from(JSON.stringify(gltf))
const paddedJson = Buffer.alloc(Math.ceil(json.length / 4) * 4, 0x20)
json.copy(paddedJson)
const header = Buffer.alloc(20)
header.writeUInt32LE(0x46546c67, 0)
header.writeUInt32LE(2, 4)
header.writeUInt32LE(28 + paddedJson.length + binary.length, 8)
header.writeUInt32LE(paddedJson.length, 12)
header.writeUInt32LE(0x4e4f534a, 16)
const binHeader = Buffer.alloc(8)
binHeader.writeUInt32LE(binary.length, 0)
binHeader.writeUInt32LE(0x004e4942, 4)
await fs.writeFile(target, Buffer.concat([header, paddedJson, binHeader, binary]))
console.log(`Office export: ${Math.round(data.length / 1024)} → ${Math.round((28 + paddedJson.length + binary.length) / 1024)} KiB.`)
