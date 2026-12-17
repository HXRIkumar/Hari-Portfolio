import test from 'node:test'
import assert from 'node:assert/strict'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { inspectStudioAssets, inspectStudioGLB, inspectWebP, selectedStudioAssets, STUDIO_BUDGETS } from './studio-assets.mjs'

function webp(width = 1, height = 1, alpha = false) {
  // A header fixture, intentionally not an encoded image; this gate does not decode pixels.
  const buffer = Buffer.alloc(26)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(buffer.length - 8, 4)
  buffer.write('WEBPVP8L', 8)
  buffer.writeUInt32LE(5, 16)
  buffer[20] = 0x2f
  buffer.writeUInt32LE((width - 1) | ((height - 1) << 14) | (Number(alpha) << 28), 21)
  return buffer
}

function fixture(change = () => {}) {
  const image = webp()
  const binary = Buffer.alloc(44 + image.length)
  binary.writeUInt16LE(0, 36)
  binary.writeUInt16LE(1, 38)
  binary.writeUInt16LE(2, 40)
  image.copy(binary, 44)
  const json = {
    asset: { version: '2.0' },
    buffers: [{ byteLength: binary.length }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 36 }, { buffer: 0, byteOffset: 36, byteLength: 6 }, { buffer: 0, byteOffset: 44, byteLength: image.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3' }, { bufferView: 1, componentType: 5123, count: 3, type: 'SCALAR' }],
    images: [{ bufferView: 2, mimeType: 'image/webp' }],
    textures: [{ extensions: { EXT_texture_webp: { source: 0 } } }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    nodes: [{ mesh: 0 }],
    scenes: [{ nodes: [0] }],
    scene: 0,
  }
  change(json, binary)
  return encode(json, binary)
}

function encode(json, binary) {
  const content = Buffer.from(JSON.stringify(json))
  const paddedJson = Buffer.concat([content, Buffer.alloc((4 - content.length % 4) % 4, 32)])
  const paddedBinary = Buffer.concat([binary, Buffer.alloc((4 - binary.length % 4) % 4)])
  const header = Buffer.alloc(12)
  header.write('glTF', 0)
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(12 + 8 + paddedJson.length + 8 + paddedBinary.length, 8)
  const jsonHeader = Buffer.alloc(8)
  jsonHeader.writeUInt32LE(paddedJson.length, 0)
  jsonHeader.writeUInt32LE(0x4e4f534a, 4)
  const binaryHeader = Buffer.alloc(8)
  binaryHeader.writeUInt32LE(paddedBinary.length, 0)
  binaryHeader.writeUInt32LE(0x004e4942, 4)
  return Buffer.concat([header, jsonHeader, paddedJson, binaryHeader, paddedBinary])
}

function sources(version = 17) {
  return [
    `const room = useGLTF('/models/studio/hari-office-v${version}.glb'); const shadow = useTexture('/models/studio/ground-shadow-v${version}.webp')`,
    `<div><img src="/not-the-poster.webp"/><img className={\`studio-poster \${ready ? 'loaded' : ''}\`} src="/posters/office-v${version}.webp" srcSet="/posters/office-small-v${version}.webp 800w, /posters/office-v${version}.webp 1600w" /></div>`,
  ]
}

test('runtime source discovery follows any selected version, not a hardcoded v4', () => {
  assert.deepEqual(selectedStudioAssets(...sources()), {
    room: '/models/studio/hari-office-v17.glb', shadow: '/models/studio/ground-shadow-v17.webp',
    poster: '/posters/office-v17.webp', smallPoster: '/posters/office-small-v17.webp',
    posterWidths: [{ path: '/posters/office-small-v17.webp', width: 800 }, { path: '/posters/office-v17.webp', width: 1600 }],
  })
})

test('source discovery ignores comments and strings that look like old loader calls', () => {
  const [office, experience] = sources()
  const noise = `// useGLTF('/models/studio/old.glb')\nconst note = "useGLTF('/models/studio/old.glb')"\n`
  assert.equal(selectedStudioAssets(noise + office, experience).room, '/models/studio/hari-office-v17.glb')
})

test('source discovery fails closed on ambiguous or dynamic runtime references', () => {
  const [office, experience] = sources()
  assert.throws(() => selectedStudioAssets(office + ";useGLTF('/models/studio/extra.glb')", experience), /one literal/)
  assert.throws(() => selectedStudioAssets("useGLTF(roomUrl);useTexture('/models/studio/shadow.webp')", experience), /one literal/)
  assert.throws(() => selectedStudioAssets(office, '<img className="studio-poster" src={poster} srcSet={posters}/>'), /statically/)
  assert.throws(() => selectedStudioAssets(office, experience.replace('800w', '1x')), /width descriptors/)
  assert.throws(() => selectedStudioAssets(office, experience.replace('1600w', '800w')), /distinct compact/)
})

test('WebP reports lossless dimensions, alpha and SHA-256 without decoding pixels', () => {
  const image = webp(800, 500, true)
  const report = inspectWebP(image)
  assert.equal(report.width, 800)
  assert.equal(report.height, 500)
  assert.equal(report.alpha, true)
  assert.equal(report.bytes, 26)
  assert.equal(report.sha256.length, 64)
})

test('WebP rejects wrong signatures, truncation, invalid payload and animated headers', () => {
  assert.throws(() => inspectWebP(Buffer.from('not webp')), /not a WebP/)
  assert.throws(() => inspectWebP(webp().subarray(0, -1)), /RIFF length/)
  const invalidPayload = webp(); invalidPayload[20] = 0
  assert.throws(() => inspectWebP(invalidPayload), /VP8L header/)
  const oversizedChunk = webp(); oversizedChunk.writeUInt32LE(600, 16)
  assert.throws(() => inspectWebP(oversizedChunk), /outside its binary range/)
  const animated = Buffer.alloc(30)
  animated.write('RIFF', 0); animated.writeUInt32LE(22, 4); animated.write('WEBPVP8X', 8)
  animated.writeUInt32LE(10, 16); animated[20] = 2
  assert.throws(() => inspectWebP(animated), /animated WebP/)
})

test('valid embedded room reports size, geometry, texture pixels and hash', () => {
  const bytes = fixture()
  const report = inspectStudioGLB(bytes)
  assert.equal(report.bytes, bytes.length)
  assert.equal(report.vertices, 3)
  assert.equal(report.triangles, 1)
  assert.equal(report.primitives, 1)
  assert.equal(report.texturePixels, 1)
  assert.equal(report.sha256.length, 64)
})

test('room transfer budget, header version, declared length and aligned chunks are enforced', () => {
  assert.throws(() => inspectStudioGLB(fixture(), { ...STUDIO_BUDGETS, roomBytes: 20 }), /exceeds/)
  const version = fixture(); version.writeUInt32LE(1, 4)
  assert.throws(() => inspectStudioGLB(version), /glTF 2.0/)
  assert.throws(() => inspectStudioGLB(fixture().subarray(0, -1)), /declared length/)
  const alignment = fixture(); alignment.writeUInt32LE(alignment.readUInt32LE(12) - 1, 12)
  assert.throws(() => inspectStudioGLB(alignment), /four-byte aligned/)
  const truncated = fixture(); truncated.writeUInt32LE(truncated.length * 4, 12)
  assert.throws(() => inspectStudioGLB(truncated), /outside its binary range/)
})

test('binary buffers, bufferViews and accessor byte ranges must all exist', () => {
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.buffers[0].byteLength = 10000 })), /BIN chunk/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.bufferViews[0].buffer = 2 })), /missing binary buffer/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.bufferViews[0].byteLength = 10000 })), /outside its binary range/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.accessors[0].count = 100 })), /Accessor 0 extends/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.accessors[0].bufferView = 300 })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.accessors[0].byteOffset = -4 })), /offset must/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.accessors[0].byteOffset = 1 })), /misaligned/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.bufferViews[0].byteStride = 4 })), /element stride/)
})

test('external and data-URI resources are rejected rather than fetched', () => {
  for (const uri of ['https://example.org/texture.webp', '../private.webp', 'data:image/webp;base64,AAAA']) {
    assert.throws(() => inspectStudioGLB(fixture((json) => { json.images[0].uri = uri })), /unexpected external/)
    assert.throws(() => inspectStudioGLB(fixture((json) => { json.buffers[0].uri = uri })), /binary buffers/)
  }
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.images[0].bufferView = 99 })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.images[0].mimeType = 'image/png' })), /embedded WebP/)
})

test('texture and material references, decoded pixels and geometry budgets are checked', () => {
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.textures[0].extensions.EXT_texture_webp.source = 9 })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.materials[0].pbrMetallicRoughness.baseColorTexture.index = 9 })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture(), { ...STUDIO_BUDGETS, maxTexturePixels: 0 }), /texture pixel budget/)
  assert.throws(() => inspectStudioGLB(fixture(), { ...STUDIO_BUDGETS, roomTriangles: 0 }), /triangles/)
  assert.throws(() => inspectStudioGLB(fixture(), { ...STUDIO_BUDGETS, roomPrimitives: 0 }), /primitive count/)
})

test('sparse accessor values and indices cannot point outside their binary views', () => {
  assert.throws(() => inspectStudioGLB(fixture((json) => {
    json.accessors[0].sparse = { count: 2, indices: { bufferView: 1, componentType: 5123 }, values: { bufferView: 0, byteOffset: 35 } }
  })), /sparse values extends/)
  assert.throws(() => inspectStudioGLB(fixture((json) => {
    json.accessors[0].sparse = { count: 3, indices: { bufferView: 1, byteOffset: 5, componentType: 5123 }, values: { bufferView: 0 } }
  })), /sparse indices extends/)
})

test('primitive references and actual triangle index values are validated', () => {
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.meshes[0].primitives[0].attributes.POSITION = 9 })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture((json, binary) => { binary.writeUInt16LE(3, 40) })), /exceeds its vertex count/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.accessors[1].count = 2 })), /incomplete/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.meshes[0].primitives[0].material = 99 })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.meshes[0].primitives[0].mode = 1 })), /triangle primitives/)
})

test('scene graph must reach every mesh and cannot contain cycles or missing nodes', () => {
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.nodes[0].children = [0] })), /cycle/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.scenes[0].nodes = [0, 0] })), /multiple parents/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { json.scenes[0].nodes = [9] })), /missing entry/)
  assert.throws(() => inspectStudioGLB(fixture((json) => { delete json.nodes[0].mesh })), /unreachable/)
})

test('compressed geometry fails closed until a decoder-aware gate is introduced', () => {
  for (const extension of ['EXT_meshopt_compression', 'KHR_draco_mesh_compression']) {
    assert.throws(() => inspectStudioGLB(fixture((json) => { json.extensionsUsed = [extension] })), /decoder-aware/)
  }
})

test('the actual runtime-selected studio room, shadow and posters pass the local gate', () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
  const report = inspectStudioAssets(root)
  assert.ok(report.room.bytes > 0)
  assert.ok(report.room.bytes <= STUDIO_BUDGETS.roomBytes)
  assert.ok(report.shadow.alpha)
  assert.equal(report.poster.width, report.selected.posterWidths[1].width)
  assert.equal(report.smallPoster.width, report.selected.posterWidths[0].width)
})
