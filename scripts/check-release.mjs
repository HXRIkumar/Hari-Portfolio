#!/usr/bin/env node
/** Read-only, offline preflight. It never builds, contacts services or publishes. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve, relative, extname, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import nextEnv from '@next/env'
import { credentialMarkers, forbiddenContent, h1Count, metadataUrls, missingPageMetadata, privatePath, validatePublicOrigin } from './release/inspect.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const production = process.argv.includes('--production')
const inspectBuild = production || process.argv.includes('--built')
if (process.argv.includes('--help')) {
  console.log('npm run check:release [-- --built | --production]\n\nDefault: offline source / public-asset checks.\n--built: also inspect the existing .next production output.\n--production: require a public HTTPS origin and matching built metadata.\nDoes not run tests, build, fetch URLs, modify files or deploy.')
  process.exit(0)
}
const unknown = process.argv.slice(2).filter((argument) => !['--built', '--production'].includes(argument))
if (unknown.length) { console.error('Unknown release-check option. Use --help.'); process.exit(2) }
nextEnv.loadEnvConfig(root, false, { info() {}, error() {} })
const failures = []
const warnings = []
const passes = []
const read = (path) => readFileSync(resolve(root, path), 'utf8')
const walk = (path) => !existsSync(path) ? [] : readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
  const child = resolve(path, entry.name)
  // Never follow a public symlink into a private directory.
  if (entry.isSymbolicLink()) { failures.push(`Symlink must be reviewed: ${relative(root, child)}`); return [] }
  return entry.isDirectory() ? walk(child) : [child]
})
const checkContent = (label, text) => {
  for (const found of forbiddenContent(text)) failures.push(`Must not ship: ${found} in ${label}`)
}
const requireFile = (path) => {
  if (!existsSync(resolve(root, path))) { failures.push(`Missing required file: ${path}`); return false }
  return true
}

const pkg = JSON.parse(read('package.json'))
if (process.versions.node.split('.')[0] !== '22') failures.push('Use Node 22.x, matching package.json and the deployment runtime.')
else passes.push(`Node ${process.versions.node}; deployment engine ${pkg.engines.node}`)
requireFile('package-lock.json')
requireFile('.env.example')
for (const command of ['build', 'start', 'lint', 'typecheck', 'test:e2e:run']) {
  if (!pkg.scripts[command]) failures.push(`Missing package script: ${command}`)
}

// Every literal root-relative file path in the source (for example '/Hari-K-Resume.pdf')
// must be served: either a file in public/ or a route handler in app/.
const assetPattern = /["'`(](\/[\w.-]+(?:\/[\w.-]+)*\.(?:pdf|png|jpe?g|webp|avif|gif|svg|ico|woff2?|ttf|otf|json|txt|xml|mp4|webm))["'`)?#]/g
const sources = [...walk(resolve(root, 'app')), ...walk(resolve(root, 'src'))].filter((file) => /\.(?:tsx?|css|mjs|json)$/.test(file))
const assetPaths = new Set()
for (const file of sources) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(assetPattern)) assetPaths.add(match[1])
  const markers = credentialMarkers(source)
  if (markers.length) failures.push(`Possible credential in ${relative(root, file)} (${markers.join(', ')}); values redacted.`)
}
for (const path of assetPaths) {
  const served = existsSync(resolve(root, `public${path}`)) ||
    ['route.ts', 'route.tsx'].some((handler) => existsSync(resolve(root, `app${path}`, handler)))
  if (!served) failures.push(`Referenced file is not served: ${path} (no public${path} or app${path}/route.ts)`)
}
passes.push(`Checked ${assetPaths.size} literal public-file references in ${sources.length} source files`)

const publicFiles = walk(resolve(root, 'public'))
for (const file of publicFiles) {
  const path = relative(resolve(root, 'public'), file)
  if (privatePath(path)) failures.push(`Private/source file is publicly downloadable: public/${path}`)
  if (statSync(file).size > 8 * 1024 * 1024) warnings.push(`Large public asset (> 8 MiB): ${path}; verify its request and transfer budget.`)
  if (['.json', '.svg', '.md', '.txt', '.js', '.html', '.css', '.xml'].includes(extname(path))) {
    const text = readFileSync(file, 'utf8')
    const markers = credentialMarkers(text)
    if (markers.length) failures.push(`Possible credential in public/${path} (${markers.join(', ')}); values redacted.`)
    checkContent(`public/${path}`, text)
  }
  if (extname(path) === '.pdf') {
    const pdf = spawnSync('pdftotext', ['-q', file, '-'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
    if (pdf.error || pdf.status !== 0) warnings.push(`Could not read the text of public/${path} (install poppler for pdftotext); check it by hand for a phone number, CGPA and old site names.`)
    else checkContent(`public/${path}`, pdf.stdout)
  }
}
passes.push(`Inspected ${publicFiles.length} public files for credentials, phone numbers, CGPA and old site names`)
warnings.push('Source credential patterns are heuristic. This is not a security audit; verify downloadable material for private data.')

const origin = process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
const originError = validatePublicOrigin(origin)
if (production && originError) failures.push(`Production canonical origin: ${originError}`)
else if (originError) warnings.push('No verified production origin in this environment. Local checks can pass; --production will require the real HTTPS domain.')
else passes.push('Configured origin is structurally suitable for public sharing (DNS/ownership not checked)')

if (inspectBuild) {
  if (requireFile('.next/BUILD_ID')) {
    const htmlFiles = walk(resolve(root, '.next/server/app')).filter((file) => file.endsWith('.html'))
    if (!htmlFiles.length) failures.push('No prerendered HTML found. Run a production build before the built-output gate.')
    let metadataCount = 0
    for (const file of htmlFiles) {
      const html = readFileSync(file, 'utf8')
      const page = relative(resolve(root, '.next/server/app'), file)
      checkContent(relative(root, file), html)
      if (h1Count(html) !== 1) failures.push(`Expected exactly one h1 in ${relative(root, file)}, found ${h1Count(html)}`)
      // Next's own error shells are never shared or indexed, so they need no canonical or share image.
      const missing = page.startsWith('_') ? [] : missingPageMetadata(html)
      if (missing.length) failures.push(`Missing ${missing.join(', ')} in ${relative(root, file)}`)
      const urls = metadataUrls(html)
      metadataCount += urls.length
      for (const value of urls) {
        let parsed
        try { parsed = new URL(value) } catch { failures.push(`Malformed metadata URL in ${relative(root, file)}`); continue }
        if (production && validatePublicOrigin(parsed.origin)) failures.push(`Non-public share/canonical URL in ${relative(root, file)}`)
        if (production && !originError && parsed.origin !== new URL(origin).origin)
          failures.push(`Built metadata origin differs from the deployment environment in ${relative(root, file)}; rebuild with the final URL.`)
      }
      if (!(process.env.VERCEL === '1' && process.env.VERCEL_ENV === 'production') && /src="[^" ]*\/_vercel\/(?:insights|speed-insights)\//.test(html))
        failures.push(`Unexpected local Vercel script tag in ${relative(root, file)}`)
    }
    if (!metadataCount) failures.push('No canonical/social metadata URLs found in built HTML.')
    passes.push(`Build ${read('.next/BUILD_ID').trim()}: inspected ${htmlFiles.length} HTML files and ${metadataCount} canonical/social URLs`)
    for (const route of ['index', 'work', 'about', 'resume', 'work/switchboard', '_not-found']) requireFile(`.next/server/app/${route}.html`)
    const routes = existsSync(resolve(root, '.next/server/app-paths-manifest.json'))
      ? Object.keys(JSON.parse(read('.next/server/app-paths-manifest.json'))) : []
    for (const route of ['/opengraph-image/route', '/work/[slug]/opengraph-image/route', '/llms.txt/route'])
      if (!routes.includes(route)) failures.push(`Missing built route: ${route.replace(/\/route$/, '')}`)
    for (const route of ['sitemap.xml', 'robots.txt', 'llms.txt']) {
      const path = `.next/server/app/${route}.body`
      if (!requireFile(path)) continue
      checkContent(path, read(path))
      if (!production || route === 'llms.txt') continue
      const body = read(path)
      const urls = route === 'sitemap.xml'
        ? [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
        : [...body.matchAll(/^(?:Host|Sitemap):\s*(\S+)/gm)].map((match) => match[1])
      if (!urls.length) failures.push(`No absolute deployment URLs found in ${path}`)
      for (const value of urls) {
        try {
          const actualOrigin = new URL(value).origin
          if (validatePublicOrigin(actualOrigin) || (!originError && actualOrigin !== new URL(origin).origin))
            failures.push(`Incorrect production origin in ${path}; rebuild with the final URL.`)
        } catch { failures.push(`Malformed production URL in ${path}`) }
      }
    }
  }
} else warnings.push('Build output not inspected. Use --built after a fresh build; use --production for the final domain gate.')

for (const message of passes) console.log(`PASS  ${message}`)
for (const message of [...new Set(warnings)]) console.log(`NOTE  ${message}`)
for (const message of [...new Set(failures)]) console.error(`FAIL  ${message}`)
console.log(`\n${failures.length ? 'BLOCKED' : 'PASS'}: ${production ? 'production-candidate' : 'local-preflight'} checks. Browser tests, live links, measured performance, owner approval and deployment are separate gates.`)
process.exitCode = failures.length ? 1 : 0
