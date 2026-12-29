import { isIP } from 'node:net'

// Accept individual, public HTTPS documents. Never rewrite a submitted HTTP
// URL to HTTPS and then claim we verified the original document.
export function sourceURL(input, base) {
  if (!input || typeof input !== 'string' || input.length > 2048) return
  const url = URL.parse(input, base)
  if (
    !url ||
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    url.href.length > 2048 ||
    !url.hostname.includes('.') ||
    isIP(url.hostname.replace(/^\[|\]$/g, '')) ||
    /\.(?:localhost|local|internal|home\.arpa)\.?$/i.test(url.hostname)
  )
    return
  return url
}

export function pageURL(input, site) {
  if (!input || typeof input !== 'string' || input.length > 2048) return
  const url = URL.parse(input)
  if (
    !url ||
    url.origin !== site ||
    url.username ||
    url.password ||
    url.search ||
    url.href.length > 2048
  )
    return
  url.hash = ''
  return url.href
}

export function publicRecord(row, site) {
  const target = pageURL(row.target, site)
  const source = sourceURL(row.source)
  if (!target || !source || source.origin === site || !row.title)
    throw Error('Invalid public mention')
  // Explicit public projection. Never serialize arbitrary columns or extra properties.
  const record = { target, source: source.href }
  for (const name of ['title', 'author', 'date', 'excerpt']) {
    if (row[name] && typeof row[name] !== 'string') throw Error('Invalid mention text')
    if (row[name]) record[name] = row[name]
  }
  return record
}
