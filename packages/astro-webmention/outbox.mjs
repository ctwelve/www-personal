import { createHash } from 'node:crypto'
import { parse, serialize } from 'parse5'
import { download, notify } from './transport.mjs'
import { sourceURL } from './urls.mjs'

function* elements(root) {
  const stack = [root]
  while (stack.length) {
    const node = stack.pop()
    if (node.tagName) yield node
    const children = node.childNodes || []
    for (let i = children.length - 1; i >= 0; i--) stack.push(children[i])
  }
}
const attr = (node, name) => node.attrs.find((a) => a.name === name)?.value || ''
const includes = (node, name, term) => attr(node, name).toLowerCase().split(/\s+/).includes(term)

export function discover({ link = '', html }, url) {
  // Commas in a URI or in quoted parameter values do not separate link-values.
  for (const value of link.split(/,\s*(?=<)/)) {
    const [, href, params] = value.match(/^\s*<([^>]+)>(.*)$/) || []
    if (!href) continue
    const rel = params.match(/;\s*rel\s*=\s*(?:"([^"]+)"|([^;\s,]+))/i)
    if (rel && (rel[1] || rel[2]).split(/\s+/).includes('webmention')) return sourceURL(href, url)
  }
  let base
  for (const node of elements(parse(html))) {
    const href = attr(node, 'href')
    if (node.tagName === 'base' && href && !base) base = URL.parse(href, url)
    if (['link', 'a'].includes(node.tagName) && includes(node, 'rel', 'webmention') && href)
      return sourceURL(href, base || url)
  }
}

async function endpointFor(target, site, read) {
  let url = sourceURL(target)
  const signal = AbortSignal.timeout(6000)
  for (let i = 0; i <= 3 && url && url.origin !== site; i++) {
    const page = await read(url, signal, { discovery: true })
    if ([401, 403, 404, 410].includes(page.status)) return
    if (page.status === 200) {
      const endpoint = discover(page, url)
      if (endpoint && endpoint.origin !== site) return endpoint
      return
    }
    if (![301, 302, 303, 307, 308].includes(page.status) || !page.location)
      throw Error('Unavailable')
    url = sourceURL(page.location, url)
  }
  throw Error('Invalid redirect')
}

export function articleVersion(body) {
  return (
    attr(body, 'data-webmention-revision') ||
    createHash('sha256').update(serialize(body)).digest('hex')
  )
}

export function documentVersion(doc) {
  const bodies = [...elements(doc)].filter((n) => includes(n, 'class', 'e-content'))
  if (bodies.length !== 1) throw Error('Expected one authored e-content region')
  return articleVersion(bodies[0])
}

// Read only published author content. Never notify a site just because it
// appears in the navigation, in the responses list, or on a preview deployment.
export async function outgoing({
  site,
  source,
  inbox,
  send = false,
  expectedVersion,
  read = download,
  post = notify,
}) {
  const url = sourceURL(source)
  if (!url || url.origin !== site || url.search || url.hash || url.href !== source)
    throw Error('Supply the full canonical URL of a published entry')
  const page = await read(url, AbortSignal.timeout(6000))
  const targets = new Set()
  let version = null
  if (page.status === 200) {
    const nodes = [...elements(parse(page.html))]
    const bodies = nodes.filter((n) => includes(n, 'class', 'e-content'))
    const canonical = nodes.find((n) => n.tagName === 'link' && includes(n, 'rel', 'canonical'))
    if (
      bodies.length !== 1 ||
      !canonical ||
      URL.parse(attr(canonical, 'href'), url)?.href !== source
    )
      throw Error('Expected a canonical essay with one e-content region')
    version = articleVersion(bodies[0])
    const base = nodes.find((n) => n.tagName === 'base' && attr(n, 'href'))
    for (const node of elements(bodies[0])) {
      if (
        node.tagName !== 'a' ||
        ['ugc', 'nofollow', 'noreferrer'].some((r) => includes(node, 'rel', r))
      )
        continue
      const dest = sourceURL(attr(node, 'href'), base ? URL.parse(attr(base, 'href'), url) : url)
      if (dest && dest.origin !== site) targets.add(dest.href)
    }
  } else if (page.status !== 410) {
    throw Error('Could not confirm publication or deletion')
  }
  if (expectedVersion !== undefined && expectedVersion !== version)
    throw Error('The live page does not match the promoted revision')
  const last = new Map((await inbox.deliveries(source)).map((r) => [r.target, r.version]))
  const results = []
  for (const target of new Set([...targets, ...last.keys()])) {
    const next = targets.has(target) ? version : null
    if (last.get(target) === next) continue
    const item = { target, change: !next ? 'removed' : last.has(target) ? 'updated' : 'added' }
    results.push(item)
    if (!send) continue
    try {
      const endpoint = await endpointFor(target, site, read)
      if (!endpoint) {
        item.status = 'no endpoint'
        continue
      }
      const status = await post(endpoint, source, target)
      if (status < 200 || status >= 300) throw Error('Not accepted')
      await inbox.delivered(source, target, next)
      item.status = 'accepted'
    } catch {
      item.status = 'failed'
    }
  }
  return results
}
