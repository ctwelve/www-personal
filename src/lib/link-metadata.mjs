import { lookup } from 'node:dns'
import { get } from 'node:https'
import { isIP } from 'node:net'
import ipaddr from 'ipaddr.js'
import { parse } from 'parse5'
import sharp from 'sharp'

// Contact only public hosts, including on redirects and image requests. Check
// the addresses actually handed to the socket, not a separate DNS preflight.
function publicLookup(host, options, done) {
  lookup(host, { ...options, all: true }, (err, addresses) => {
    if (err) return done(err)
    const allowed = addresses.filter(({ address }) => ipaddr.process(address).range() === 'unicast')
    if (!allowed.length) return done(new Error('No public address'))
    if (options.all) return done(null, allowed)
    done(null, allowed[0].address, allowed[0].family)
  })
}

export function webURL(value, base) {
  if (!value || !URL.canParse(value, base)) return
  const url = new URL(value, base)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port)
    return
  if (
    isIP(url.hostname.replace(/^\[|\]$/g, '')) ||
    !url.hostname.includes('.') ||
    /\.(?:local|localhost|internal)\.?$/i.test(url.hostname)
  )
    return
  return url
}

async function read(url, accept, limit, signal, redirects = 3) {
  const target = webURL(url)
  if (!target) throw new Error('Unsupported address')
  target.protocol = 'https:'
  const response = await new Promise((resolve, reject) => {
    get(
      target,
      {
        signal,
        lookup: publicLookup,
        headers: { accept, 'user-agent': 'cTwelve.net/1.0 (+https://ctwelve.net/)' },
      },
      resolve,
    ).on('error', reject)
  })
  const { statusCode, headers } = response
  if (statusCode !== 200) {
    response.destroy()
    if (redirects && [301, 302, 303, 307, 308].includes(statusCode) && headers.location) {
      return read(new URL(headers.location, target), accept, limit, signal, redirects - 1)
    }
    throw new Error('Unavailable preview')
  }
  const type = headers['content-type']?.split(';')[0].trim().toLowerCase()
  if (!accept.split(', ').includes(type)) {
    response.destroy()
    throw new Error('Unexpected content type')
  }
  const chunks = []
  let bytes = 0
  for await (const chunk of response) {
    bytes += chunk.length
    chunks.push(chunk)
    if (bytes >= limit) break
    if (type === 'text/html' && chunk.includes('</head>')) break
  }
  if (bytes > limit && type !== 'text/html') throw new Error('Oversize preview')
  return { body: Buffer.concat(chunks).subarray(0, limit), url: target }
}

const clean = (str, max) =>
  typeof str === 'string' ? str.replace(/\s+/g, ' ').trim().slice(0, max) : ''

export function openGraph(html, url) {
  const root = parse(html).childNodes.find((node) => node.tagName === 'html')
  const head = root.childNodes.find((node) => node.tagName === 'head')
  const tags = new Map()
  for (const node of head.childNodes) {
    if (node.tagName !== 'meta') continue
    const attrs = Object.fromEntries(node.attrs.map(({ name, value }) => [name, value]))
    const key = (attrs.property || attrs.name)?.toLowerCase()
    if (key && attrs.content && !tags.has(key)) tags.set(key, attrs.content)
  }
  const title = clean(tags.get('og:title') || tags.get('twitter:title'), 240)
  if (!title) return
  const image =
    tags.get('og:image:secure_url') ||
    tags.get('og:image') ||
    tags.get('og:image:url') ||
    tags.get('twitter:image') ||
    tags.get('twitter:image:src')
  return {
    title,
    site: clean(tags.get('og:site_name'), 70),
    description: clean(
      tags.get('og:description') || tags.get('twitter:description') || tags.get('description'),
      320,
    ),
    image: webURL(image, url)?.href,
  }
}

async function thumbnail(url, wide, signal) {
  const { body } = await read(
    url,
    'image/jpeg, image/png, image/webp, image/avif',
    4 * 1024 * 1024,
    signal,
  )
  const image = sharp(body, { limitInputPixels: 20_000_000 })
  const { width, height, format } = await image.metadata()
  if (width < 100 || height < 60 || !['jpeg', 'png', 'webp', 'heif'].includes(format)) return
  const buf = await image
    .autoOrient()
    .resize(wide ? 840 : 360, wide ? 473 : 320, {
      fit: 'cover',
      withoutEnlargement: true,
    })
    .webp({ quality: 74 })
    .toBuffer()
  if (buf.length <= 96 * 1024) return 'data:image/webp;base64,' + buf.toString('base64')
}

// Only read structured fields. Third-party HTML and oEmbed players are never rendered.
export async function linkMetadata(url, video) {
  const signal = AbortSignal.timeout(6500)
  let info
  try {
    if (video) {
      const endpoint = new URL(video.oembed)
      endpoint.searchParams.set('url', video.watch)
      endpoint.searchParams.set('format', 'json')
      const { body } = await read(
        endpoint,
        'application/json, application/json+oembed',
        65536,
        signal,
      )
      const data = JSON.parse(body)
      info = {
        title: clean(data.title, 240),
        description: clean(data.author_name, 90),
        image: data.thumbnail_url,
      }
    } else {
      const page = await read(url, 'text/html, application/xhtml+xml', 512 * 1024, signal)
      info = openGraph(page.body.toString(), page.url)
    }
  } catch {
    // A missing card must never make a post unpublishable.
  }
  if (!info && !video) return
  const image = webURL(info?.image) || video?.poster
  const poster =
    image && !signal.aborted
      ? await thumbnail(image, !!video, signal).catch(() => undefined)
      : undefined
  return { title: info?.title, description: info?.description, site: info?.site, poster }
}
