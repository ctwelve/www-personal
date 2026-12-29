import { pageURL, sourceURL } from './urls.mjs'
import { processOne } from './verify.mjs'
export { processOne } from './verify.mjs'

const limit = 16384
function reply(status, message) {
  return new Response(message, {
    status,
    headers: { 'cache-control': 'no-store', 'content-type': 'text/plain; charset=utf-8' },
  })
}

async function parameters(request) {
  if (!request.body || Number(request.headers.get('content-length')) > limit) return
  const reader = request.body.getReader()
  const chunks = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return
    }
    chunks.push(value)
  }
  const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'))
  if (form.getAll('source').length !== 1 || form.getAll('target').length !== 1) return
  return { source: form.get('source'), target: form.get('target') }
}

// Only fetch a fixed file on the configured site. Neither the Host header
// nor the submitted target determines where the receiver fetches the index.
export function targetIndex(manifestURL) {
  let cached,
    expires = 0
  return async (page) => {
    if (Date.now() >= expires) {
      const res = await fetch(manifestURL, { redirect: 'error', signal: AbortSignal.timeout(4000) })
      if (!res.ok) throw Error('Target index unavailable')
      const list = await res.json()
      if (!Array.isArray(list)) throw Error('Invalid target index')
      cached = new Set(list)
      expires = Date.now() + 60000
    }
    return cached.has(page)
  }
}

export function createReceiver({ site, accepts, inbox, waitUntil, verify }) {
  return async (request) => {
    if (request.method !== 'POST') return reply(405, 'Send a POST request.')
    const type = request.headers.get('content-type')?.split(';')[0].toLowerCase().trim()
    if (type !== 'application/x-www-form-urlencoded')
      return reply(415, 'Use URL-encoded form data.')
    const input = await parameters(request).catch(() => undefined)
    const source = sourceURL(input?.source)
    const page = pageURL(input?.target, site)
    if (!source || !page || source.origin === site) return reply(400, 'Invalid source or target.')
    try {
      if (!(await accepts(page))) return reply(400, 'This page does not accept Webmentions.')
      const store = inbox()
      const { id, limited } = await store.enqueue(source.href, new URL(input.target).href)
      if (limited) return reply(429, 'Please try again later.')
      if (id && waitUntil) {
        waitUntil(
          processOne(store, id, verify).catch(() => {
            console.warn('Webmention verification deferred. Run the inbox worker to retry.')
          }),
        )
      }
      return reply(202, 'Thanks! Your link has been submitted for verification and review.')
    } catch {
      return reply(503, 'The Webmention inbox is temporarily unavailable.')
    }
  }
}
