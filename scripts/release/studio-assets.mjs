import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { resolve, relative, sep } from 'node:path'
import ts from 'typescript'

export const STUDIO_BUDGETS = Object.freeze({
  roomBytes: 5 * 1024 * 1024,
  roomTriangles: 200_000,
  roomPrimitives: 16,
  maxTextureDimension: 8192,
  maxTexturePixels: 32 * 1024 * 1024,
  shadowBytes: 1024 * 1024,
  posterBytes: 200 * 1024,
  smallPosterBytes: 75 * 1024,
})

function ensure(condition, message) {
  if (!condition) throw new Error(message)
}
function integer(value, label, minimum = 0) {
  ensure(Number.isSafeInteger(value) && value >= minimum, `${label} must be an integer ≥ ${minimum}.`)
  return value
}
function entry(array, index, label) {
  integer(index, label)
  ensure(Array.isArray(array) && index < array.length, `${label} refers to a missing entry.`)
  return array[index]
}
function range(offset, length, limit, label) {
  integer(offset, `${label} offset`)
  integer(length, `${label} length`, 1)
  ensure(Number.isSafeInteger(offset + length) && offset + length <= limit, `${label} extends outside its binary range.`)
}
function fingerprint(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

/** Static source contract: fail closed if the runtime stops selecting literal assets. */
export function selectedStudioAssets(officeSource, experienceSource) {
  const office = ts.createSourceFile('OfficeScene.tsx', officeSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const experience = ts.createSourceFile('StudioExperience.tsx', experienceSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const rooms = new Set()
  const shadows = new Set()
  const posterElements = []
  function visitOffice(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const argument = node.arguments[0]
      if (argument && ts.isStringLiteralLike(argument)) {
        if (node.expression.text === 'useGLTF' && argument.text.startsWith('/models/studio/')) rooms.add(argument.text)
        if (node.expression.text === 'useTexture' && argument.text.startsWith('/models/studio/')) shadows.add(argument.text)
      }
    }
    ts.forEachChild(node, visitOffice)
  }
  function attribute(node, name) {
    const found = node.attributes.properties.find((item) => ts.isJsxAttribute(item) && item.name.getText(experience) === name)
    if (!found?.initializer) return undefined
    if (ts.isStringLiteral(found.initializer)) return found.initializer.text
    if (ts.isJsxExpression(found.initializer) && found.initializer.expression && ts.isStringLiteralLike(found.initializer.expression)) return found.initializer.expression.text
    return undefined
  }
  function visitExperience(node) {
    if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && node.tagName.getText(experience) === 'img') {
      const className = node.attributes.properties.find((item) => ts.isJsxAttribute(item) && item.name.getText(experience) === 'className')
      if (className?.getText(experience).includes('studio-poster')) posterElements.push(node)
    }
    ts.forEachChild(node, visitExperience)
  }
  visitOffice(office)
  visitExperience(experience)
  ensure(rooms.size === 1, 'Expected one literal useGLTF studio-room URL; update the gate if the runtime selection contract changes.')
  ensure(shadows.size === 1, 'Expected one literal useTexture studio-shadow URL; update the gate if the runtime selection contract changes.')
  ensure(posterElements.length === 1, 'Expected one studio-poster image; update the gate if the poster markup changes.')
  const poster = attribute(posterElements[0], 'src')
  const srcSet = attribute(posterElements[0], 'srcSet')
  ensure(poster && srcSet, 'Studio poster src and srcSet must be statically inspectable local URLs.')
  const candidates = srcSet.split(',').map((part) => {
    const match = part.trim().match(/^(\S+)\s+(\d+)w$/)
    ensure(match, 'Studio poster srcSet must use explicit width descriptors.')
    return { path: match[1], width: integer(Number(match[2]), 'srcSet width', 1) }
  }).sort((a, b) => a.width - b.width)
  ensure(candidates.length === 2 && candidates[0].width < candidates[1].width && candidates[1].path === poster,
    'Expected distinct compact and full-size poster candidates with the full-size candidate matching src.')
  return { room: [...rooms][0], shadow: [...shadows][0], poster, smallPoster: candidates[0].path, posterWidths: candidates }
}

/** Container/header integrity only; browser decode/visual review remains a separate check. */
export function inspectWebP(bytes, label = 'WebP') {
  ensure(bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP', `${label} is not a WebP container.`)
  ensure(bytes.readUInt32LE(4) + 8 === bytes.length, `${label} RIFF length does not match the file.`)
  let offset = 12
  let declaredSize
  let pixelSize
  let alpha = false
  while (offset < bytes.length) {
    ensure(offset + 8 <= bytes.length, `${label} has a truncated chunk header.`)
    const tag = bytes.toString('ascii', offset, offset + 4)
    const length = bytes.readUInt32LE(offset + 4)
    const start = offset + 8
    range(start, length, bytes.length, `${label} ${tag}`)
    if (tag === 'VP8X') {
      ensure(length === 10 && !declaredSize, `${label} has an invalid VP8X header.`)
      declaredSize = [bytes.readUIntLE(start + 4, 3) + 1, bytes.readUIntLE(start + 7, 3) + 1]
      alpha = Boolean(bytes[start] & 16)
      ensure(!(bytes[start] & 2), `${label} must be a still image, not an animated WebP.`)
    } else if (tag === 'VP8 ') {
      ensure(length >= 10 && bytes.subarray(start + 3, start + 6).equals(Buffer.from([0x9d, 0x01, 0x2a])), `${label} has an invalid VP8 frame header.`)
      ensure(!pixelSize, `${label} contains duplicate image payloads.`)
      pixelSize = [bytes.readUInt16LE(start + 6) & 0x3fff, bytes.readUInt16LE(start + 8) & 0x3fff]
    } else if (tag === 'VP8L') {
      ensure(length >= 5 && bytes[start] === 0x2f, `${label} has an invalid VP8L header.`)
      ensure(!pixelSize, `${label} contains duplicate image payloads.`)
      const bits = bytes.readUInt32LE(start + 1)
      pixelSize = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1]
      alpha ||= Boolean((bits >>> 28) & 1)
      ensure((bits >>> 29) === 0, `${label} has an unsupported VP8L version.`)
    } else if (tag === 'ALPH') alpha = true
    offset = start + length + length % 2
    ensure(offset <= bytes.length, `${label} is missing chunk padding.`)
  }
  ensure(pixelSize && pixelSize.every((value) => value > 0), `${label} has no readable image dimensions.`)
  ensure(!declaredSize || declaredSize.every((value, index) => value === pixelSize[index]), `${label} canvas and image dimensions disagree.`)
  return { bytes: bytes.length, width: pixelSize[0], height: pixelSize[1], alpha, sha256: fingerprint(bytes) }
}

const componentBytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }
const typeShape = { SCALAR: [1, 1], VEC2: [2, 1], VEC3: [3, 1], VEC4: [4, 1], MAT2: [2, 2], MAT3: [3, 3], MAT4: [4, 4] }

/** Deliberately validates the static, uncompressed, embedded-WebP room contract. */
export function inspectStudioGLB(bytes, budgets = STUDIO_BUDGETS) {
  ensure(bytes.length <= budgets.roomBytes, `Room exceeds ${budgets.roomBytes} bytes (${bytes.length} bytes).`)
  ensure(bytes.length >= 20 && bytes.toString('ascii', 0, 4) === 'glTF', 'Room is not a GLB container.')
  ensure(bytes.readUInt32LE(4) === 2, 'Only glTF 2.0 GLB is supported.')
  ensure(bytes.readUInt32LE(8) === bytes.length, 'GLB declared length does not match the file.')
  const chunks = []
  let offset = 12
  while (offset < bytes.length) {
    ensure(offset + 8 <= bytes.length, 'GLB has a truncated chunk header.')
    const length = bytes.readUInt32LE(offset)
    ensure(length % 4 === 0, 'GLB chunk length is not four-byte aligned.')
    range(offset + 8, length, bytes.length, 'GLB chunk')
    chunks.push({ type: bytes.readUInt32LE(offset + 4), content: bytes.subarray(offset + 8, offset + 8 + length) })
    offset += 8 + length
  }
  ensure(chunks.length === 2 && chunks[0].type === 0x4e4f534a && chunks[1].type === 0x004e4942,
    'Studio GLB must contain exactly JSON followed by embedded BIN.')
  let gltf
  try { gltf = JSON.parse(chunks[0].content.toString('utf8')) } catch { throw new Error('GLB JSON is invalid.') }
  ensure(gltf.asset?.version === '2.0', 'GLB asset.version must be 2.0.')
  ensure(Array.isArray(gltf.buffers) && gltf.buffers.length === 1, 'Studio GLB must use one embedded binary buffer.')
  ensure(!('uri' in gltf.buffers[0]), 'External or data-URI binary buffers are not allowed in the studio GLB.')
  const binaryLength = integer(gltf.buffers[0].byteLength, 'Buffer byteLength', 1)
  ensure(binaryLength <= chunks[1].content.length && chunks[1].content.length - binaryLength <= 3, 'Embedded buffer length does not match the BIN chunk.')
  ensure(!gltf.extensionsUsed?.some((name) => /meshopt|draco/i.test(name)), 'Compressed geometry needs a decoder-aware validation gate; do not silently skip its binary ranges.')
  const binary = chunks[1].content.subarray(0, binaryLength)
  for (const [index, view] of (gltf.bufferViews ?? []).entries()) {
    ensure(view.buffer === 0, `bufferView ${index} refers to a missing binary buffer.`)
    range(view.byteOffset ?? 0, view.byteLength, binaryLength, `bufferView ${index}`)
    if (view.byteStride !== undefined) {
      integer(view.byteStride, `bufferView ${index} byteStride`, 4)
      ensure(view.byteStride <= 252 && view.byteStride % 4 === 0, `bufferView ${index} has an invalid byteStride.`)
    }
  }
  for (const [index, accessor] of (gltf.accessors ?? []).entries()) {
    const width = componentBytes[accessor.componentType]
    const shape = typeShape[accessor.type]
    ensure(width && shape, `Accessor ${index} has an unsupported component or type.`)
    const count = integer(accessor.count, `Accessor ${index} count`, 1)
    const elementBytes = shape[1] > 1 ? Math.ceil(shape[0] * width / 4) * 4 * shape[1] : shape[0] * width
    if (accessor.bufferView !== undefined) {
      const view = entry(gltf.bufferViews, accessor.bufferView, `Accessor ${index} bufferView`)
      const stride = view.byteStride ?? elementBytes
      ensure(stride >= elementBytes && stride % width === 0, `Accessor ${index} has an invalid element stride.`)
      const start = accessor.byteOffset ?? 0
      ensure(start % width === 0 && ((view.byteOffset ?? 0) + start) % width === 0, `Accessor ${index} is misaligned.`)
      range(start, (count - 1) * stride + elementBytes, view.byteLength, `Accessor ${index}`)
    } else ensure(accessor.sparse, `Accessor ${index} has no binary data or sparse values.`)
    if (accessor.sparse) {
      const sparse = accessor.sparse
      integer(sparse.count, `Accessor ${index} sparse count`, 1)
      ensure(sparse.count <= count, `Accessor ${index} sparse count exceeds its element count.`)
      ensure([5121, 5123, 5125].includes(sparse.indices?.componentType), `Accessor ${index} sparse indices must be unsigned integers.`)
      const indicesView = entry(gltf.bufferViews, sparse.indices.bufferView, `Accessor ${index} sparse index bufferView`)
      const valuesView = entry(gltf.bufferViews, sparse.values?.bufferView, `Accessor ${index} sparse value bufferView`)
      range(sparse.indices.byteOffset ?? 0, sparse.count * componentBytes[sparse.indices.componentType], indicesView.byteLength, `Accessor ${index} sparse indices`)
      range(sparse.values.byteOffset ?? 0, sparse.count * elementBytes, valuesView.byteLength, `Accessor ${index} sparse values`)
    }
  }
  const images = (gltf.images ?? []).map((image, index) => {
    ensure(!('uri' in image), `Image ${index} has an unexpected external or data URI.`)
    ensure(image.mimeType === 'image/webp', `Image ${index} must be an optimized embedded WebP.`)
    const view = entry(gltf.bufferViews, image.bufferView, `Image ${index} bufferView`)
    const start = view.byteOffset ?? 0
    const report = inspectWebP(binary.subarray(start, start + view.byteLength), `Image ${index}`)
    ensure(Math.max(report.width, report.height) <= budgets.maxTextureDimension, `Image ${index} exceeds the texture dimension budget.`)
    return report
  })
  ensure(images.length > 0, 'Studio GLB has no baked image.')
  const texturePixels = images.reduce((sum, image) => sum + image.width * image.height, 0)
  ensure(texturePixels <= budgets.maxTexturePixels, 'Room exceeds the decoded texture pixel budget.')
  for (const [index, texture] of (gltf.textures ?? []).entries()) {
    const source = texture.extensions?.EXT_texture_webp?.source ?? texture.source
    entry(gltf.images, source, `Texture ${index} image`)
    if (texture.sampler !== undefined) entry(gltf.samplers, texture.sampler, `Texture ${index} sampler`)
  }
  function materialTextures(value, label) {
    if (!value || typeof value !== 'object') return
    for (const [key, child] of Object.entries(value)) {
      if (key.endsWith('Texture') && child && typeof child === 'object') entry(gltf.textures, child.index, `${label} ${key}`)
      else if (key !== 'extras') materialTextures(child, label)
    }
  }
  for (const [index, material] of (gltf.materials ?? []).entries()) materialTextures(material, `Material ${index}`)
  let triangles = 0
  let vertices = 0
  let primitives = 0
  for (const [meshIndex, mesh] of (gltf.meshes ?? []).entries()) {
    ensure(Array.isArray(mesh.primitives) && mesh.primitives.length > 0, `Mesh ${meshIndex} has no primitives.`)
    for (const primitive of mesh.primitives) {
      primitives++
      ensure((primitive.mode ?? 4) === 4, `Mesh ${meshIndex} must use triangle primitives.`)
      const position = entry(gltf.accessors, primitive.attributes?.POSITION, `Mesh ${meshIndex} position accessor`)
      ensure(position.type === 'VEC3', `Mesh ${meshIndex} positions must be VEC3.`)
      vertices += position.count
      for (const attributeIndex of Object.values(primitive.attributes)) {
        const attribute = entry(gltf.accessors, attributeIndex, `Mesh ${meshIndex} attribute`)
        ensure(attribute.count === position.count, `Mesh ${meshIndex} attribute counts disagree.`)
      }
      if (primitive.material !== undefined) entry(gltf.materials, primitive.material, `Mesh ${meshIndex} material`)
      let count = position.count
      if (primitive.indices !== undefined) {
        const indices = entry(gltf.accessors, primitive.indices, `Mesh ${meshIndex} indices`)
        ensure(indices.type === 'SCALAR' && [5121, 5123, 5125].includes(indices.componentType) && !indices.sparse, `Mesh ${meshIndex} needs non-sparse unsigned triangle indices.`)
        const view = entry(gltf.bufferViews, indices.bufferView, `Mesh ${meshIndex} index bufferView`)
        const width = componentBytes[indices.componentType]
        const start = (view.byteOffset ?? 0) + (indices.byteOffset ?? 0)
        for (let item = 0; item < indices.count; item++) {
          const value = binary.readUIntLE(start + item * (view.byteStride ?? width), width)
          ensure(value < position.count, `Mesh ${meshIndex} index ${item} exceeds its vertex count.`)
        }
        count = indices.count
      }
      ensure(count % 3 === 0, `Mesh ${meshIndex} triangle index count is incomplete.`)
      triangles += count / 3
    }
  }
  ensure(primitives > 0 && primitives <= budgets.roomPrimitives, `Room primitive count is outside the 1–${budgets.roomPrimitives} budget.`)
  ensure(triangles <= budgets.roomTriangles, `Room exceeds ${budgets.roomTriangles} triangles.`)
  ensure(Array.isArray(gltf.scenes) && gltf.scenes.length > 0, 'Room has no scene.')
  const scene = entry(gltf.scenes, gltf.scene ?? 0, 'Default scene')
  const reachableMeshes = new Set()
  const visited = new Set()
  function visit(index, ancestry = new Set()) {
    ensure(!ancestry.has(index), 'Scene node graph contains a cycle.')
    ensure(!visited.has(index), 'A scene node has multiple parents.')
    const node = entry(gltf.nodes, index, 'Scene node')
    visited.add(index)
    if (node.mesh !== undefined) { entry(gltf.meshes, node.mesh, 'Node mesh'); reachableMeshes.add(node.mesh) }
    const next = new Set([...ancestry, index])
    for (const child of node.children ?? []) visit(child, next)
  }
  ensure(Array.isArray(scene.nodes) && scene.nodes.length > 0, 'Default scene has no root nodes.')
  for (const node of scene.nodes) visit(node)
  ensure(reachableMeshes.size === gltf.meshes.length, 'Room contains unreachable mesh geometry.')
  return { bytes: bytes.length, sha256: fingerprint(bytes), vertices, triangles, primitives, texturePixels, images }
}

function publicFile(root, assetPath, budget) {
  ensure(/^\/(?:models\/studio|posters)\/[A-Za-z0-9_./-]+$/.test(assetPath) && !assetPath.split('/').includes('..'), `Unsafe or non-local studio asset path: ${assetPath}`)
  const publicRoot = resolve(root, 'public')
  const file = resolve(publicRoot, assetPath.slice(1))
  ensure(!lstatSync(file).isSymbolicLink() && realpathSync(file).startsWith(`${realpathSync(publicRoot)}${sep}`), `Studio asset escapes public/: ${assetPath}`)
  ensure(statSync(file).isFile(), `Studio asset is not a regular file: ${assetPath}`)
  ensure(statSync(file).size <= budget, `${assetPath} exceeds its ${budget}-byte transfer budget.`)
  return readFileSync(file)
}

/** Read-only, offline checks of the assets actually selected by the source tree. */
export function inspectStudioAssets(root, budgets = STUDIO_BUDGETS) {
  const read = (file) => readFileSync(resolve(root, file), 'utf8')
  const selected = selectedStudioAssets(read('src/components/studio/OfficeScene.tsx'), read('src/components/studio/StudioExperience.tsx'))
  const room = inspectStudioGLB(publicFile(root, selected.room, budgets.roomBytes), budgets)
  const shadow = inspectWebP(publicFile(root, selected.shadow, budgets.shadowBytes), 'Ground shadow')
  const poster = inspectWebP(publicFile(root, selected.poster, budgets.posterBytes), 'Full poster')
  const smallPoster = inspectWebP(publicFile(root, selected.smallPoster, budgets.smallPosterBytes), 'Compact poster')
  ensure(shadow.alpha, 'Ground shadow WebP must preserve transparency.')
  ensure(shadow.width === shadow.height && shadow.width <= budgets.maxTextureDimension, 'Ground shadow must be square and within the texture dimension budget.')
  ensure(poster.width === selected.posterWidths[1].width && smallPoster.width === selected.posterWidths[0].width, 'Poster dimensions do not match their srcSet width descriptors.')
  ensure(poster.width * smallPoster.height === smallPoster.width * poster.height, 'Compact and full posters have different aspect ratios.')
  return { selected, budgets, room, shadow, poster, smallPoster, sourceRoot: relative(process.cwd(), root) || '.' }
}
