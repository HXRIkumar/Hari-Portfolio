import test from 'node:test'
import assert from 'node:assert/strict'
import { credentialMarkers, forbiddenContent, h1Count, metadataUrls, missingPageMetadata, privatePath, validatePublicOrigin } from './inspect.mjs'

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

test('forbidden content finds phone numbers, CGPA and old names without echoing them', () => {
  for (const text of ['+91 98765 43210', 'call 9876543210.', '+91-98765-43210', '(98765 43210)', '919876543210', '+1 415 555 0123'])
    assert.deepEqual(forbiddenContent(text), ['phone number'], text)
  assert.deepEqual(forbiddenContent('<a href="tel:+1">x</a>'), ['tel: link'])
  assert.deepEqual(forbiddenContent('CGPA 9.1'), ['CGPA'])
  assert.deepEqual(forbiddenContent('font: Bricolage Grotesque'), ['old site name "Bricolage"'])
  assert.deepEqual(forbiddenContent('class="EvalMatrix_root__x1"'), ['old site name "EvalMatrix"'])
  assert.deepEqual(forbiddenContent('the /studio route'), ['old site name "studio"'])
})

test('forbidden content ignores the figures, dates and hashes the site publishes', () => {
  for (const text of ['116,709 CVEs, 191 attacked', '0 of 8,142', '3,000 of 3,000', 'Jul 2026 – Dec 2026', '2023 – 2027',
    '+13.2 points, 95% CI +7.8 to +19.0', 'blob/07a8378e64cfe9aaf85829602d2f0caa7a70726a/bench', '1766400000000',
    'about 177 PRs across 12 repositories', '1.7 / 6.0 ms', 'chunks/255-7494a9ede854e6b1.js', '2026-12-22', '$0.0028'])
    assert.deepEqual(forbiddenContent(text), [], text)
})

test('page metadata and h1 checks read the built HTML', () => {
  const html = '<link rel="canonical" href="https://portfolio.dev/work"/><meta property="og:title" content="Work"/>' +
    '<meta content="https://portfolio.dev/og.png" property="og:image"/><h1 class="x">Work</h1>'
  assert.deepEqual(missingPageMetadata(html), [])
  assert.deepEqual(missingPageMetadata('<meta property="og:title" content=""/>'), ['canonical', 'og:title', 'og:image'])
  assert.equal(h1Count(html), 1)
  assert.equal(h1Count('<h1>a</h1><h1 id="b">b</h1><h2>c</h2>'), 2)
  assert.equal(h1Count('<header><h2>x</h2></header>'), 0)
})
