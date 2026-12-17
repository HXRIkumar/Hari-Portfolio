#!/usr/bin/env node
/** Read-only, offline preflight. It never builds, contacts services or publishes. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { resolve, relative, extname, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import nextEnv from '@next/env'
import { credentialMarkers, inspectTarGzip, metadataUrls, privatePath, validatePublicOrigin } from './release/inspect.mjs'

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
const requireFile = (path) => {
  if (!existsSync(resolve(root, path))) { failures.push(`Missing required file: ${path}`); return false }
  return true
}

const pkg = JSON.parse(read('package.json'))
if (process.versions.node.split('.')[0] !== '22') failures.push('Use Node 22.x, matching package.json and the deployment runtime.')
else passes.push(`Node ${process.versions.node}; deployment engine ${pkg.engines.node}`)
requireFile('package-lock.json')
for (const command of ['build', 'start', 'lint', 'typecheck', 'test:e2e:run']) {
  if (!pkg.scripts[command]) failures.push(`Missing package script: ${command}`)
}
for (const file of ['docs/STUDIO-SOURCES.md', 'docs/licenses/henry-portfolio-MIT.txt', '.env.example']) requireFile(file)
if (existsSync(resolve(root, 'docs/licenses/henry-portfolio-MIT.txt')) && !read('docs/licenses/henry-portfolio-MIT.txt').includes('Permission is hereby granted'))
  failures.push('The retained source license does not contain its permission notice.')

const sources = [...walk(resolve(root, 'app')), ...walk(resolve(root, 'src'))].filter((file) => /\.(?:tsx?|css|mjs|json)$/.test(file))
const assetPaths = new Set()
for (const file of sources) {
  const source = readFileSync(file, 'utf8')
  for (const match of source.matchAll(/["'`(](\/(?:models|posters|wallpapers|images|downloads)\/[^"'`\s)]+)["'`)]/g)) {
    if (!match[1].includes('${')) assetPaths.add(match[1].split(/[?#]/)[0])
  }
  const markers = credentialMarkers(source)
  if (markers.length) failures.push(`Possible credential in ${relative(root, file)} (${markers.join(', ')}); values redacted.`)
}
for (const path of assetPaths) requireFile(`public${path}`)
passes.push(`Checked ${assetPaths.size} literal public-asset references in ${sources.length} source files`)

const publicFiles = walk(resolve(root, 'public'))
let archiveEntries = 0
for (const file of publicFiles) {
  const path = relative(resolve(root, 'public'), file)
  if (privatePath(path)) failures.push(`Private/source file is publicly downloadable: public/${path}`)
  if (statSync(file).size > 8 * 1024 * 1024) warnings.push(`Large public asset (> 8 MiB): ${path}; verify its request and transfer budget.`)
  if (/\.(?:tgz|tar\.gz)$/.test(path)) {
    try {
      for (const entry of inspectTarGzip(readFileSync(file))) {
        archiveEntries++
        if (privatePath(entry.path)) failures.push(`Unsafe archive entry: ${path} → ${entry.path}`)
        if (entry.markers.length) failures.push(`Possible credential in ${path} → ${entry.path} (${entry.markers.join(', ')}); values redacted.`)
      }
    } catch { failures.push(`Archive could not be safely inspected: ${path}`) }
  } else if (['.json', '.svg', '.md', '.txt', '.js', '.html', '.css'].includes(extname(path))) {
    const markers = credentialMarkers(readFileSync(file, 'utf8'))
    if (markers.length) failures.push(`Possible credential in public/${path} (${markers.join(', ')}); values redacted.`)
  }
}
passes.push(`Inspected ${publicFiles.length} public files and ${archiveEntries} archive entries without extracting them`)
if (existsSync(resolve(root, 'public/hari-k-resume.pdf')))
  warnings.push('Legacy public/hari-k-resume.pdf needs owner verification; the current UI requests a résumé by email. Do not advertise this PDF as approved.')
warnings.push('Source credential patterns are heuristic. This is not a security audit; verify project screenshots and downloadable material for private data.')

const origin = process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '')
const originError = validatePublicOrigin(origin)
if (production && originError) failures.push(`Production canonical origin: ${originError}`)
else if (originError) warnings.push('No verified production origin in this environment. Local checks can pass; --production will require the real HTTPS domain.')
else passes.push('Configured origin is structurally suitable for public sharing (DNS/ownership not checked)')

if (inspectBuild) {
  if (requireFile('.next/BUILD_ID')) {
    const htmlFiles = walk(resolve(root, '.next/server/app')).filter((file) => file.endsWith('.html') && !relative(resolve(root, '.next/server/app'), file).startsWith('dev/'))
    if (!htmlFiles.length) failures.push('No prerendered HTML found. Run a production build before the built-output gate.')
    let metadataCount = 0
    for (const file of htmlFiles) {
      const html = readFileSync(file, 'utf8')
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
    for (const route of ['index.html', 'work.html', 'contact.html', 'os.html']) requireFile(`.next/server/app/${route}`)
    for (const route of ['sitemap.xml', 'robots.txt']) {
      const path = `.next/server/app/${route}.body`
      if (!requireFile(path)) continue
      if (!production) continue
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
