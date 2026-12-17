import test from 'node:test'
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { credentialMarkers, inspectTarGzip, metadataUrls, privatePath, validatePublicOrigin } from './inspect.mjs'

test('public origin rejects local, private, placeholder and credential-bearing destinations', () => {
  for (const url of ['', 'not a url', 'http://portfolio.dev', 'https://localhost', 'https://localhost.local',
    'https://127.0.0.1', 'https://10.0.0.1', 'https://[::1]', 'https://example.com', 'https://portfolio.test',
    'https://name:password@portfolio.dev', 'https://portfolio.dev/path', 'https://portfolio.dev/?query=yes',
    'https://portfolio.dev/#section', 'https://portfolio.dev:3001']) {
    assert.ok(validatePublicOrigin(url), url)
  }
  assert.equal(validatePublicOrigin('https://portfolio.dev'), null)
  assert.equal(validatePublicOrigin('https://hari-portfolio.vercel.app/'), null)
})

test('private files are rejected without hiding safe starter configuration', () => {
  for (const path of ['.env', '.env.local', 'nested/.env.production', '../private.txt', '/absolute.txt',
    'data/store.sqlite', '.runtime/config.json', 'scene.blend', '.git/config', 'key.pem', 'node_modules/a.js']) {
    assert.equal(privatePath(path), true, path)
  }
  for (const path of ['.env.example', 'nested/.env.example', 'README.md', 'models/office.glb', 'test-fixtures.json'])
    assert.equal(privatePath(path), false, path)
})

test('credential heuristics report categories rather than credential values', () => {
  assert.deepEqual(credentialMarkers('-----BEGIN PRIVATE KEY-----'), ['private key'])
  assert.deepEqual(credentialMarkers(`token=${'ghp_'}${'a'.repeat(36)}`), ['GitHub token'])
  assert.deepEqual(credentialMarkers('const token = process.env.GITHUB_TOKEN'), [])
})

test('metadata parser checks canonical and share fields with either attribute order', () => {
  const html = '<link href="https://portfolio.dev/work" rel="canonical"/>' +
    '<meta property="og:image" content="https://portfolio.dev/cover.png"/>' +
    '<meta content="https://portfolio.dev/cover.png" name="twitter:image"/>' +
    '<meta name="description" content="A useful portfolio"/>'
  assert.deepEqual(metadataUrls(html), ['https://portfolio.dev/work', 'https://portfolio.dev/cover.png', 'https://portfolio.dev/cover.png'])
})

function archiveEntry(path, content, type = '0') {
  const text = Buffer.from(content)
  const header = Buffer.alloc(512)
  header.write(path, 0, 100)
  header.write(text.length.toString(8).padStart(11, '0') + '\0', 124, 12)
  header.write(type, 156, 1)
  return Buffer.concat([header, text, Buffer.alloc((512 - text.length % 512) % 512), Buffer.alloc(1024)])
}

function paxRecord(key, value) {
  const body = `${key}=${value}\n`
  let size = Buffer.byteLength(body) + 2
  while (Buffer.byteLength(`${size} ${body}`) !== size) size = Buffer.byteLength(`${size} ${body}`)
  return `${size} ${body}`
}

function archive(...entries) {
  return gzipSync(Buffer.concat([...entries.map((entry) => entry.subarray(0, -1024)), Buffer.alloc(1024)]))
}

test('macOS PAX extended metadata does not reject an otherwise safe starter', () => {
  const buffer = archive(
    archiveEntry('PaxHeader/README.md', paxRecord('mtime', '1790000000') + paxRecord('SCHILY.xattr.com.apple.provenance', 'opaque'), 'x'),
    archiveEntry('README.md', 'Safe starter'),
  )
  assert.equal(inspectTarGzip(buffer).filter((entry) => entry.type === '0')[0].path, 'README.md')
})

test('PAX path overrides are inspected and applied only to the next entry', () => {
  const entries = inspectTarGzip(archive(
    archiveEntry('PaxHeader/safe.txt', paxRecord('path', '../.env'), 'x'),
    archiveEntry('safe.txt', 'Hidden private file'),
    archiveEntry('README.md', 'Safe starter'),
  ))
  assert.equal(entries[1].path, '../.env')
  assert.equal(privatePath(entries[1].path), true)
  assert.equal(entries[2].path, 'README.md')
})

test('PAX parser rejects malformed records, hidden links, sparse data and invalid sizes', () => {
  for (const content of ['900 path=missing\n', '0 x=y\n', paxRecord('linkpath', '../private'),
    paxRecord('GNU.sparse.map', '0,50'), paxRecord('size', '-1')]) {
    assert.throws(() => inspectTarGzip(archive(archiveEntry('PaxHeader/file', content, 'x'), archiveEntry('file', 'data'))))
  }
})

test('the actual downloadable starter is inspectable and has no private paths or credential markers', () => {
  const entries = inspectTarGzip(readFileSync(new URL('../../public/downloads/contentops/contentops-starter.tgz', import.meta.url)))
  assert.ok(entries.some((entry) => entry.path === 'README.md'))
  assert.ok(entries.some((entry) => entry.path === '.env.example'))
  assert.deepEqual(entries.filter((entry) => privatePath(entry.path)), [])
  assert.deepEqual(entries.filter((entry) => entry.markers.length), [])
})

test('starter archive is inspected in memory; no paths are extracted', () => {
  assert.deepEqual(inspectTarGzip(gzipSync(archiveEntry('README.md', 'Safe starter'))), [
    { path: 'README.md', type: '0', markers: [] },
  ])
  assert.throws(() => inspectTarGzip(gzipSync(archiveEntry('linked', '', '2'))), /unsupported/)
  assert.throws(() => inspectTarGzip(gzipSync(Buffer.alloc(512))), /no readable entries/)
  assert.throws(() => inspectTarGzip(Buffer.from('not gzip')))
})
