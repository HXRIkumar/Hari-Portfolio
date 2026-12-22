import test from 'node:test'
import assert from 'node:assert/strict'
import { credentialMarkers, metadataUrls, privatePath, validatePublicOrigin } from './inspect.mjs'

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
  for (const path of ['.env.example', 'nested/.env.example', 'README.md', 'public/Hari-K-Resume.pdf', 'test-fixtures.json'])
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
