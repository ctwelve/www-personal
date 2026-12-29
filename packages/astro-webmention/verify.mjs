import { parse } from 'parse5'
import { sourceURL } from './urls.mjs'
import { download } from './transport.mjs'

const clean = (text, length) =>
  text
    ?.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
    .trim()
    .slice(0, length)

// Parse the complete document. A URL in a script, text or a metadata field
// does not establish a link. Resolve relative links against the final URL.
export function readMention(html, url, target) {
  const root = parse(html).childNodes.find((n) => n.tagName === 'html')
  const head = root.childNodes.find((n) => n.tagName === 'head')
  const fields = new Map()
  let base, title
  for (const node of head.childNodes) {
    const attrs = Object.fromEntries((node.attrs || []).map((a) => [a.name, a.value]))
    if (node.tagName === 'base' && attrs.href && !base) base = URL.parse(attrs.href, url)
    if (node.tagName === 'title') title ||= node.childNodes[0]?.value
    if (node.tagName !== 'meta') continue
    const key = (attrs.name || attrs.property)?.toLowerCase()
    if (key && attrs.content && !fields.has(key)) fields.set(key, attrs.content)
  }
  const stack = [root]
  while (stack.length) {
    const node = stack.pop()
    if (node.tagName === 'a' || node.tagName === 'area') {
      const link = node.attrs.find((a) => a.name === 'href')?.value
      if (link && URL.parse(link, base || url)?.href === target) {
        const date = fields.get('article:published_time')?.slice(0, 10)
        return {
          title: clean(fields.get('og:title') || title, 200) || url.hostname,
          author: clean(fields.get('author'), 100),
          date:
            /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
              ? date
              : undefined,
          excerpt: clean(fields.get('og:description') || fields.get('description'), 280),
        }
      }
    }
    for (const child of node.childNodes || []) stack.push(child)
  }
  return null
}

export async function verify({ source, target }, read = download) {
  const signal = AbortSignal.timeout(6000)
  let url = sourceURL(source)
  for (let hop = 0; hop <= 3; hop++) {
    if (!url || url.origin === new URL(target).origin) throw Error('Unsupported source')
    const { status, html, location } = await read(url, signal)
    if (status === 410) return null
    if (status === 200) return readMention(html, url, target)
    if (![301, 302, 303, 307, 308].includes(status) || !location) throw Error('Unavailable source')
    url = sourceURL(location, url)
  }
  throw Error('Too many redirects')
}

export async function processOne(inbox, id, check = verify) {
  const job = await inbox.claim(id)
  if (!job) return false
  let result
  try {
    result = await check(job)
  } catch {
    // A network failure is not proof that an approved mention was removed.
    await inbox.retry(job)
    return true
  }
  await inbox.finish(job, result)
  return true
}
