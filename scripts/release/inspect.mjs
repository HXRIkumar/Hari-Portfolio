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

/** Phone numbers, CGPA and the old site's names must never ship. Reports labels, never the matched text. */
export function forbiddenContent(text) {
  const found = []
  const phone = /(?<![\w+-]|\d[.,])(\+\d{1,3}[ -]?)?\d{2,5}(?:[ -]?\d{2,5}){1,4}(?![\w-]|[.,]\d)/g
  for (const match of text.matchAll(phone)) {
    const digits = match[0].replace(/\D/g, '')
    const international = Boolean(match[1]) && digits.length >= 11 && digits.length <= 15
    const indianMobile = (digits.length === 10 && /^[6-9]/.test(digits)) || (digits.length === 12 && /^91[6-9]/.test(digits))
    if (international || indianMobile) { found.push('phone number'); break }
  }
  if (/\btel:/i.test(text)) found.push('tel: link')
  if (/\bC\.?G\.?P\.?A\b/i.test(text)) found.push('CGPA')
  for (const name of ['Bricolage', 'EvalMatrix', 'studio'])
    if (new RegExp(`\\b${name}`, 'i').test(text)) found.push(`old site name "${name}"`)
  return found
}

/** Share metadata every page's built HTML must carry. Returns what is missing. */
export function missingPageMetadata(html) {
  const present = new Set()
  for (const tag of html.matchAll(/<(?:link|meta)\b[^>]*>/gi)) {
    const attributes = Object.fromEntries([...tag[0].matchAll(/([\w:-]+)="([^"]*)"/g)].map((match) => [match[1], match[2]]))
    if (attributes.rel === 'canonical' && attributes.href) present.add('canonical')
    const key = attributes.property ?? attributes.name
    if (['og:title', 'og:image'].includes(key) && attributes.content) present.add(key)
  }
  return ['canonical', 'og:title', 'og:image'].filter((key) => !present.has(key))
}

/** Count of <h1> elements in HTML. */
export function h1Count(html) {
  return (html.match(/<h1[\s>]/gi) ?? []).length
}
