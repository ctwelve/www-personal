import { parseFragment } from 'parse5'
import archive from '../data/link-cards.json' with { type: 'json' }
import { linkMetadata, webURL } from './link-metadata.mjs'

function startTime(value) {
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value || '')
  if (!match) return 0
  const [, h = 0, m = 0, s = 0] = match
  const seconds = h * 3600 + m * 60 + Number(s)
  return Number.isSafeInteger(seconds) ? seconds : 0
}

// Player origins and URL shapes are ours, never taken from a page's metadata.
export function videoFor(url) {
  const host = url.hostname.replace(/^www\./, '')
  const path = url.pathname
  if (['youtube.com', 'm.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
    const id =
      host === 'youtu.be'
        ? path.slice(1).replace(/\/$/, '')
        : path === '/watch'
          ? url.searchParams.get('v')
          : /^\/(?:embed|shorts|live)\/([^/]+)\/?$/.exec(path)?.[1]
    if (!id || !/^[\w-]{11}$/.test(id)) return
    const start = startTime(
      url.searchParams.get('t') ||
        url.searchParams.get('start') ||
        new URLSearchParams(url.hash.slice(1)).get('t'),
    )
    return {
      provider: 'YouTube',
      watch: 'https://www.youtube.com/watch?v=' + id,
      oembed: 'https://www.youtube.com/oembed',
      player:
        'https://www.youtube-nocookie.com/embed/' +
        id +
        '?autoplay=1' +
        (start ? '&start=' + start : ''),
      poster: 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg',
    }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = /^\/(?:video\/)?(\d+)\/?$/.exec(path)?.[1]
    if (id)
      return {
        provider: 'Vimeo',
        watch: 'https://vimeo.com/' + id,
        oembed: 'https://vimeo.com/api/oembed.json',
        player: 'https://player.vimeo.com/video/' + id + '?autoplay=1&dnt=1',
      }
  }
  if (host === 'ted.com' || host === 'embed.ted.com') {
    const slug = /^\/talks\/([\w-]+)\/?$/.exec(path)?.[1]
    if (slug)
      return {
        provider: 'TED',
        watch: 'https://www.ted.com/talks/' + slug,
        oembed: 'https://www.ted.com/services/v1/oembed.json',
        player: 'https://embed.ted.com/talks/' + slug,
      }
  }
}

function standalone(node) {
  if (node.tagName !== 'p' || node.attrs.length) return
  const children = node.childNodes.filter((n) => n.nodeName !== '#text' || n.value.trim())
  if (children.length !== 1) return
  const [child] = children
  let href, label
  if (
    child.tagName === 'a' &&
    child.attrs.every((a) => ['href', 'title'].includes(a.name)) &&
    child.childNodes.every((n) => n.nodeName === '#text')
  ) {
    href = child.attrs.find((a) => a.name === 'href')?.value
    label = child.childNodes
      .map((n) => n.value)
      .join('')
      .trim()
  } else if (child.nodeName === '#text' && /^https?:\/\/[^\s<>]+$/i.test(child.value.trim())) {
    href = child.value.trim()
  }
  const url = webURL(href)
  if (!url) return
  if (label === href || label === url.href) label = ''
  return { url, label }
}

const lookups = new Map()
function cached(url, video) {
  const key = video?.watch || url.href
  if (archive[key]) return archive[key]
  if (process.env.CARDS_OFFLINE === '1') return
  if (!lookups.has(key)) lookups.set(key, linkMetadata(url, video))
  return lookups.get(key)
}

// Splice at top-level paragraph boundaries. Keep Astro's own HTML verbatim
// everywhere else, including quotes, code, footnotes and failed previews.
export async function articleParts(html, lookup = cached) {
  const { childNodes } = parseFragment(html, { sourceCodeLocationInfo: true })
  const links = []
  for (const node of childNodes) {
    const link = standalone(node)
    if (link && node.sourceCodeLocation) links.push({ ...link, ...node.sourceCodeLocation })
  }
  const parts = []
  let cursor = 0
  for (let i = 0; i < links.length; i += 4) {
    const batch = await Promise.all(
      links.slice(i, i + 4).map(async (link) => {
        const { url, label } = link
        const video = videoFor(url)
        const data = await lookup(url, video)
        if (!data && !video) return
        const title = label || data?.title || (video ? 'Watch on ' + video.provider : '')
        const domain = url.hostname.replace(/^www\./, '')
        return {
          ...link,
          card: {
            href: url.href,
            title,
            site: video?.provider || data?.site || domain,
            description: data?.description,
            poster: data?.poster,
            player: video?.player,
          },
        }
      }),
    )
    for (const item of batch) {
      if (!item) continue
      parts.push(html.slice(cursor, item.startOffset), item.card)
      cursor = item.endOffset
    }
  }
  parts.push(html.slice(cursor))
  return parts
}
