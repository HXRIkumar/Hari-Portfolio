#!/usr/bin/env node
/**
 * Acquire one CC0 source asset for Blender; never add it directly to the web bundle.
 * Run from the repository root: node scripts/studio/acquire-polyhaven-plant.mjs
 * Offline integrity check: node scripts/studio/acquire-polyhaven-plant.mjs --verify
 * Existing files with a different hash are preserved and cause an error.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Box3, Matrix4, Quaternion, Vector3 } from 'three';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const destination = path.join(root, 'assets/studio/reference/polyhaven/potted_plant_02');
const metadataFile = path.join(destination, 'source-manifest.json');
const api = 'https://api.polyhaven.com/files/potted_plant_02';
const userAgent = 'HariPortfolioAssetAcquisition/1.0 (local Blender source preparation)';
const modelName = 'potted_plant_02_2k.gltf';
const verifyOnly = process.argv.includes('--verify');

if (process.argv.includes('--help')) {
  console.log('Acquire the Poly Haven CC0 potted_plant_02 glTF 2K source and verify its MD5/size.\nUsage: node scripts/studio/acquire-polyhaven-plant.mjs [--verify]');
  process.exit(0);
}
if (process.argv.slice(2).some((argument) => argument !== '--verify')) throw new Error('Unknown argument. Use --help.');

function safeTarget(relative) {
  if (path.isAbsolute(relative) || relative.includes('\\') || relative.split('/').some((part) => part === '..' || part === '.')) {
    throw new Error(`Unsafe source-relative path: ${relative}`);
  }
  const target = path.resolve(destination, relative);
  if (!target.startsWith(`${destination}${path.sep}`)) throw new Error(`Path escaped asset folder: ${relative}`);
  return target;
}

async function fetchBytes(url, isMetadata = false) {
  const parsed = new URL(url);
  const allowed = isMetadata ? parsed.href === api : parsed.hostname === 'dl.polyhaven.org' && parsed.pathname.startsWith('/file/ph-assets/Models/');
  if (parsed.protocol !== 'https:' || !allowed) throw new Error(`Unexpected download URL: ${url}`);
  const response = await fetch(url, { headers: { 'User-Agent': userAgent }, signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${response.status} while fetching ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

function verify(bytes, entry, name) {
  const md5 = createHash('md5').update(bytes).digest('hex');
  if (bytes.length !== entry.size || md5 !== entry.md5) throw new Error(`Integrity mismatch for ${name}; existing data was not overwritten.`);
  return { path: name, bytes: bytes.length, md5, sha256: createHash('sha256').update(bytes).digest('hex') };
}

let manifest;
try {
  manifest = JSON.parse(await readFile(metadataFile, 'utf8'));
} catch (error) {
  if (error.code !== 'ENOENT' || verifyOnly) throw error;
  const metadata = JSON.parse((await fetchBytes(api, true)).toString('utf8'));
  const selected = metadata.gltf?.['2k']?.gltf;
  if (!selected || !selected.include || !selected.md5) throw new Error('The official glTF 2K metadata is missing.');
  manifest = { asset: 'potted_plant_02', resolution: '2k', format: 'gltf', source: 'https://polyhaven.com/a/potted_plant_02', license: 'CC0-1.0', metadataUrl: api, selected };
  await mkdir(destination, { recursive: true });
  await writeFile(metadataFile, `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' });
}

const entries = { [modelName]: manifest.selected, ...manifest.selected.include };
const checked = [];
for (const [relative, entry] of Object.entries(entries)) {
  const target = safeTarget(relative);
  let bytes;
  try {
    bytes = await readFile(target);
  } catch (error) {
    if (error.code !== 'ENOENT' || verifyOnly) throw error;
    bytes = await fetchBytes(entry.url);
    verify(bytes, entry, relative);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes, { flag: 'wx' });
  }
  checked.push(verify(bytes, entry, relative));
  console.log(`Verified ${relative} (${bytes.length.toLocaleString('en-US')} bytes)`);
}

const gltf = JSON.parse(await readFile(safeTarget(modelName), 'utf8'));
for (const reference of [...gltf.buffers, ...gltf.images]) {
  if (!entries[reference.uri]) throw new Error(`Missing declared dependency: ${reference.uri}`);
}
const buffers = await Promise.all(gltf.buffers.map((buffer) => readFile(safeTarget(buffer.uri))));
const totalBounds = new Box3();
const point = new Vector3();
const meshes = [];
function visit(index, parent) {
  const node = gltf.nodes[index];
  const local = node.matrix ? new Matrix4().fromArray(node.matrix) : new Matrix4().compose(new Vector3().fromArray(node.translation ?? [0, 0, 0]), new Quaternion().fromArray(node.rotation ?? [0, 0, 0, 1]), new Vector3().fromArray(node.scale ?? [1, 1, 1]));
  const world = parent.clone().multiply(local);
  if (node.mesh !== undefined) {
    const bounds = new Box3();
    let vertices = 0;
    let triangles = 0;
    for (const primitive of gltf.meshes[node.mesh].primitives) {
      const accessor = gltf.accessors[primitive.attributes.POSITION];
      if (accessor.componentType !== 5126 || accessor.type !== 'VEC3' || accessor.sparse) throw new Error('Unsupported position accessor; do not report guessed dimensions.');
      const view = gltf.bufferViews[accessor.bufferView];
      const bytes = buffers[view.buffer];
      const offset = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
      const stride = view.byteStride ?? 12;
      for (let vertex = 0; vertex < accessor.count; vertex++) {
        const start = offset + vertex * stride;
        point.set(bytes.readFloatLE(start), bytes.readFloatLE(start + 4), bytes.readFloatLE(start + 8)).applyMatrix4(world);
        bounds.expandByPoint(point);
      }
      vertices += accessor.count;
      if ((primitive.mode ?? 4) !== 4) throw new Error('Non-triangle primitive; do not report guessed triangle count.');
      triangles += (primitive.indices === undefined ? accessor.count : gltf.accessors[primitive.indices].count) / 3;
    }
    totalBounds.union(bounds);
    meshes.push({ name: node.name, vertices, triangles, min: bounds.min.toArray(), max: bounds.max.toArray(), size: bounds.getSize(new Vector3()).toArray() });
  }
  for (const child of node.children ?? []) visit(child, world);
}
for (const node of gltf.scenes[gltf.scene ?? 0].nodes) visit(node, new Matrix4());
const report = { asset: manifest.asset, license: manifest.license, source: manifest.source, integrity: 'Every downloaded file matches the official metadata size and MD5.', totalBytes: checked.reduce((total, file) => total + file.bytes, 0), files: checked, measurements: { method: 'Every POSITION vertex transformed by glTF node world matrices', units: 'metres; glTF Y-up; size is width, height, depth', min: totalBounds.min.toArray(), max: totalBounds.max.toArray(), size: totalBounds.getSize(new Vector3()).toArray(), triangles: meshes.reduce((total, mesh) => total + mesh.triangles, 0), meshes } };
await writeFile(path.join(destination, 'integrity-report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ destination, totalBytes: report.totalBytes, measurements: report.measurements }, null, 2));
