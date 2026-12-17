/** Reproducible, local reference-asset preparation. See docs/STUDIO-SOURCES.md. */
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import sharp from 'sharp'

const reference = process.argv[2]
if (!reference) throw new Error('Pass the local portfolio-website checkout path.')
const output = path.resolve('assets/studio/reference')
await mkdir(output, { recursive: true })
for (const [folder, model, texture, name] of [
  ['World', 'environment.glb', 'baked_environment.jpg', 'environment'],
  ['Decor', 'decor.glb', 'baked_decor_modified.jpg', 'decor'],
]) {
  await copyFile(path.join(reference, 'static/models', folder, model), path.join(output, `${name}.glb`))
  await sharp(path.join(reference, 'static/models', folder, texture))
    .resize({ width: 2048, withoutEnlargement: true }).webp({ quality: 88 })
    .toFile(path.join(output, `${name}.webp`))
}
await mkdir('docs/licenses', { recursive: true })
await copyFile(path.join(reference, 'LICENSE.md'), 'docs/licenses/henry-portfolio-MIT.txt')
// Blender needs the pre-meshopt source for editing; it is never served publicly.
const source = execFileSync('git', ['show', '6ba828d^:public/models/macbook.glb'], { maxBuffer: 20 * 1024 * 1024 })
await mkdir('assets/studio', { recursive: true })
await writeFile('assets/studio/macbook-source.glb', source)
const files = await Promise.all(['environment.glb', 'environment.webp', 'decor.glb', 'decor.webp'].map(async name => ({ name, bytes: (await readFile(path.join(output, name))).length })))
console.log(files)
