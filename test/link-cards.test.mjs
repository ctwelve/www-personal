import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { articleParts, videoFor } from '../src/lib/link-cards.mjs'
import { openGraph, webURL } from '../src/lib/link-metadata.mjs'

const url = 'https://example.org/story'
const a = '<a href="' + url + '">A title I wrote</a>'
const lookup = async () => ({ title: 'Publisher title', description: 'A short description.' })

test('only whole paragraphs turn into cards, keeping article text and link labels', async () => {
  const before = '<p>An inline ' + a + '.</p>\n'
  const html =
    before + '<p> ' + a + ' </p><p>' + url + '</p><p><a href="' + url + '">' + url + '</a></p>'
  const parts = await articleParts(html, lookup)
  assert.equal(parts[0], before)
  assert.deepEqual(
    parts.filter((p) => p.title).map((p) => p.title),
    ['A title I wrote', 'Publisher title', 'Publisher title'],
  )
  assert.equal(parts[1].site, 'example.org')
  assert.equal(parts[3].href, url)
})

test('inline links, code, images, quotes, multiple links and relative URLs pass through exactly', async () => {
  const html = [
    '<p>Before ' + a + '</p>',
    '<p>' + a + '!</p>',
    '<p>' + a + a + '</p>',
    '<pre><code>' + url + '</code></pre>',
    '<blockquote><p>' + a + '</p></blockquote>',
    '<p><a href="' + url + '"><img alt="A photo" src="/photo.png"></a></p>',
    '<p><a href="/blog/">Blog</a></p>',
    '<p><a href="mailto:test@example.org">Email</a></p>',
  ].join('\n')
  assert.deepEqual(await articleParts(html, () => assert.fail('Unexpected lookup')), [html])
})

test('missing metadata leaves the link intact and does not swallow the next paragraph', async () => {
  const before = '<p>' + a + '</p>\n'
  const html = before + '<p>https://example.org/other</p><p>Last line.</p>'
  const parts = await articleParts(html, (u) => (u.pathname === '/other' ? lookup() : undefined))
  assert.equal(parts[0], before)
  assert.equal(parts[1].title, 'Publisher title')
  assert.equal(parts[2], '<p>Last line.</p>')
})

test('Open Graph and Twitter metadata use text fields and resolve relative images', () => {
  const fields = openGraph(
    '<meta content="One &amp; Two" property="og:title"><meta name="twitter:title" content="Secondary">' +
      '<meta property="og:site_name" content="The Journal"><meta name="twitter:description" content="A story">' +
      '<meta property="og:image" content="../image.jpg"><meta property="og:video" content="https://example.org/player">',
    url,
  )
  assert.deepEqual(fields, {
    title: 'One & Two',
    site: 'The Journal',
    description: 'A story',
    image: 'https://example.org/image.jpg',
  })
  assert.equal(openGraph('<meta name="twitter:title" content="Text only">', url).title, 'Text only')
  assert.equal(openGraph('<title>Just a title</title>', url), undefined)
  assert.equal(
    openGraph(
      '<meta property="og:title" content="Story"><meta property="og:image" content="data:,x">',
      url,
    ).image,
    undefined,
  )
})

test('ignore non-web addresses, credentials, literal IPs and local names', () => {
  for (const value of [
    'file:///doc',
    'mailto:x@y',
    'https://name@example.org/',
    'http://127.0.0.1',
    'https://[::1]/',
    'http://localhost/',
    'https://printer.local/',
    'https://example.org:9000/',
  ]) {
    assert.equal(webURL(value), undefined, value)
  }
})

test('supported video URLs get fixed players and usable links even without metadata', async () => {
  const id = 'b86dzTFJbkc'
  const watch = 'https://www.youtube.com/watch?v=' + id
  for (const href of [
    watch,
    'https://youtu.be/' + id,
    'https://www.youtube.com/shorts/' + id,
    'https://www.youtube-nocookie.com/embed/' + id,
  ]) {
    const [, card] = await articleParts('<p>' + href + '</p>', () => undefined)
    assert.equal(card.player, 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1')
    assert.equal(card.href, href)
  }
  assert.match(videoFor(new URL(watch + '&t=1m23s')).player, /&start=83$/)
  assert.match(videoFor(new URL(watch + '#t=78')).player, /&start=78$/)
  assert.equal(
    videoFor(new URL('https://www.ted.com/talks/some_talk')).player,
    'https://embed.ted.com/talks/some_talk',
  )
  assert.match(
    videoFor(new URL('https://vimeo.com/123456')).player,
    /^https:\/\/player\.vimeo\.com\/video\/123456\?/,
  )
  assert.equal(videoFor(new URL('https://youtube.com.example.org/watch?v=' + id)), undefined)
  assert.equal(videoFor(new URL('https://youtube.com/watch?v=invalid')), undefined)
})

test('archived previews have local WebP posters, independent of publisher availability', async () => {
  const data = JSON.parse(readFileSync('src/data/link-cards.json', 'utf8'))
  for (const [href, entry] of Object.entries(data)) {
    const [, card] = await articleParts('<p>' + href + '</p>')
    assert.equal(card.title, entry.title)
    assert.match(card.poster, /^\/link-cards\/[\w.-]+\.webp$/)
    assert.equal(readFileSync('public' + card.poster).toString('ascii', 8, 12), 'WEBP')
  }
})
