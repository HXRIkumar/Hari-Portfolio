import { gunzipSync } from 'node:zlib'

/** Reject origins that could produce unusable canonical / social share links. */
export function validatePublicOrigin(value) {
  let url
  try { url = new URL(value) } catch { return 'Use a valid absolute HTTPS origin.' }
  if (url.protocol !== 'https:') return 'Public release URLs must use HTTPS.'
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/')
    return 'Use an origin without credentials, path, query or fragment.'
  if (url.port) return 'Public release origins must use the default HTTPS port.'
  const host = url.hostname.toLowerCase().replace(/\.$/, '')
  if (!host.includes('.') || /(^|\.)(localhost|local|test|invalid|example)$/.test(host))
    return 'Use a public production hostname, not a local or example hostname.'
  if (host.startsWith('[')) return 'Use the production domain, not an IP literal.'
  if (/^\d+(\.\d+){3}$/.test(host)) return 'Use the production domain, not an IP literal.'
  if (host === 'example.com' || host.endsWith('.example.com') ||
      host === 'example.org' || host.endsWith('.example.org') ||
      host === 'example.net' || host.endsWith('.example.net'))
    return 'Replace the example hostname with the production domain.'
  return null
}

/** Conservative heuristic, not a credential/security certification. Never echoes values. */
export function credentialMarkers(text) {
  return [
    ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
    ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
    ['provider key', /\bsk-(?:proj-|ant-api\d+-)?[A-Za-z0-9_-]{32,}\b/],
    ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
    ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
  ].filter(([, pattern]) => pattern.test(text)).map(([label]) => label)
}

export function privatePath(path) {
  const normalized = path.replaceAll('\\', '/')
  return normalized.startsWith('/') || normalized.split('/').includes('..') ||
    /(^|\/)(?:\.git|\.runtime|node_modules)(?:\/|$)/.test(normalized) ||
    /(^|\/)\.env(?!\.example$)(?:\.[^/]*)?$/.test(normalized) ||
    /\.(?:pem|key|sqlite3?|db|blend\d*|log)$/i.test(normalized)
}

/** Inspect public starter archives in memory. Never extracts or executes an entry. */
export function inspectTarGzip(buffer) {
  const tar = gunzipSync(buffer, { maxOutputLength: 64 * 1024 * 1024 })
  const entries = []
  let globalPax = {}
  let localPax = {}
  let offset = 0
  while (offset + 512 <= tar.length) {
    const header = tar.subarray(offset, offset + 512)
    if (header.every((byte) => byte === 0)) break
    const field = (start, length) => header.subarray(start, start + length).toString('utf8').replace(/\0.*$/s, '')
    const name = field(0, 100)
    const prefix = field(345, 155)
    const headerPath = prefix ? `${prefix}/${name}` : name
    const sizeField = field(124, 12).trim() || '0'
    if (!/^[0-7]+$/.test(sizeField)) throw new Error('Archive uses an unsupported size encoding.')
    const type = field(156, 1)
    const metadata = { ...globalPax, ...localPax }
    const isPax = type === 'x' || type === 'g'
    const size = !isPax && metadata.size !== undefined ? Number(metadata.size) : Number.parseInt(sizeField, 8)
    if (!Number.isSafeInteger(size) || size < 0 || offset + 512 + size > tar.length)
      throw new Error('Archive has an invalid or truncated entry.')
    if (type !== '' && type !== '0' && type !== '5' && !isPax)
      throw new Error('Archive contains a link or unsupported metadata entry; inspect it manually.')
    const content = tar.subarray(offset + 512, offset + 512 + size)
    const path = isPax ? headerPath : (metadata.path ?? headerPath)
    // macOS tar emits PAX timestamp/xattr records. Parse their byte lengths and
    // path/size overrides rather than either rejecting all PAX or blindly skipping
    // it (which could hide a traversal path behind a harmless header filename).
    if (isPax) {
      const extended = parsePax(content)
      if (type === 'g') globalPax = { ...globalPax, ...extended }
      else localPax = { ...localPax, ...extended }
    } else localPax = {}
    entries.push({ path, type, markers: credentialMarkers(content.toString('utf8')) })
    offset += 512 + Math.ceil(size / 512) * 512
  }
  if (!entries.length) throw new Error('Archive has no readable entries.')
  return entries
}

function parsePax(content) {
  const result = {}
  let offset = 0
  while (offset < content.length) {
    const space = content.indexOf(32, offset)
    if (space < 0) throw new Error('Archive has a malformed PAX record.')
    const lengthText = content.subarray(offset, space).toString('ascii')
    if (!/^[1-9]\d*$/.test(lengthText)) throw new Error('Archive has an invalid PAX length.')
    const length = Number(lengthText)
    if (!Number.isSafeInteger(length) || length <= space - offset + 2 || offset + length > content.length || content[offset + length - 1] !== 10)
      throw new Error('Archive has a truncated PAX record.')
    const record = content.subarray(space + 1, offset + length - 1).toString('utf8')
    const equals = record.indexOf('=')
    if (equals <= 0) throw new Error('Archive has a malformed PAX field.')
    const key = record.slice(0, equals)
    const value = record.slice(equals + 1)
    if (!/^(?:path|size|[mac]time|uid|gid|uname|gname|charset|hdrcharset|comment|(?:LIBARCHIVE|SCHILY)\.xattr\..+)$/.test(key))
      throw new Error('Archive has unsupported PAX metadata; inspect it manually.')
    if (key === 'size' && !/^\d+$/.test(value)) throw new Error('Archive has an invalid PAX size.')
    if (key === 'path' && (!value || value.includes('\0'))) throw new Error('Archive has an invalid PAX path.')
    if (key === 'path' || key === 'size') result[key] = value
    offset += length
  }
  return result
}

export function metadataUrls(html) {
  const urls = []
  for (const tag of html.matchAll(/<(?:link|meta)\b[^>]*>/gi)) {
    const attributes = Object.fromEntries([...tag[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map((match) => [match[1], match[2]]))
    if (attributes.rel === 'canonical') urls.push(attributes.href)
    if (['og:url', 'og:image', 'twitter:image'].includes(attributes.property ?? attributes.name))
      urls.push(attributes.content)
  }
  return urls.filter(Boolean)
}
