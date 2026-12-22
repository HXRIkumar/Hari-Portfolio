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
