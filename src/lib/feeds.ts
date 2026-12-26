import { entryID, publishedPosts, postPath, author, siteName, description } from './blog'

export const xml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')

export function xmlResponse(body: string, type = 'application/xml') {
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n' + body, {
    headers: { 'Content-Type': type + '; charset=utf-8' },
  })
}

export async function feedItems(site: URL) {
  const posts = (await publishedPosts()).slice(0, 50)
  const ids = new Set<string>()
  return posts.map((post) => {
    const id = entryID(post, site)
    if (ids.has(id)) throw new Error('Duplicate feed ID ' + id)
    ids.add(id)
    const { data } = post
    if (post.rendered?.html === undefined) throw new Error('Missing rendered post ' + post.id)
    const url = new URL(postPath(post), site)
    // Feed readers don't necessarily resolve links relative to the article.
    const html = post.rendered.html.replace(
      /\b(href|src)="([^"]+)"/g,
      (_, attr, path) => attr + '="' + new URL(path, url).href + '"',
    )
    return {
      id,
      url: url.href,
      title: data.title,
      tags: data.tags,
      content_html: html,
      date_published: data.pubDate.toISOString(),
      date_modified: (data.updated ?? data.pubDate).toISOString(),
      authors: [{ name: author.name, url: 'https://x.com/' + author.handle }],
    }
  })
}
type FeedItem = Awaited<ReturnType<typeof feedItems>>[number]
function tags(item: FeedItem, atom = false) {
  return item.tags
    .map((label) =>
      atom ? `<category term="${xml(label)}"/>` : `<category>${xml(label)}</category>`,
    )
    .join('')
}
export function rss(site: URL, items: FeedItem[]) {
  return xmlResponse(
    `<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
 <channel><title>${siteName}</title><link>${site.origin}</link><description>${description}</description>
 <atom:link href="${site.origin}/feed.xml" rel="self" type="application/rss+xml"/>
 ${items
   .map(
     (item) => `<item>
 <guid isPermaLink="false">${xml(item.id)}</guid><link>${xml(item.url)}</link>
 <title>${xml(item.title)}</title><pubDate>${new Date(item.date_published).toUTCString()}</pubDate>
 <dc:creator>${xml(author.name)}</dc:creator>${tags(item)}
 <atom:updated>${item.date_modified}</atom:updated>
 <content:encoded>${xml(item.content_html)}</content:encoded>
 </item>`,
   )
   .join('\n')}
 </channel></rss>`,
    'application/rss+xml',
  )
}
export function atom(site: URL, items: FeedItem[]) {
  const updated = items.reduce(
    (date, item) => (item.date_modified > date ? item.date_modified : date),
    '1970-01-01T00:00:00.000Z',
  )
  return xmlResponse(
    `<feed xmlns="http://www.w3.org/2005/Atom">
 <id>${site.origin}/blog</id><title>${siteName}</title>
 <author><name>${siteName}</name><uri>${site.origin}</uri></author><updated>${updated}</updated>
 <link rel="self" href="${site.origin}/feed.atom"/><link href="${site.origin}/blog/"/>
 ${items
   .map(
     (item) => `<entry>
 <id>${xml(item.id)}</id><title>${xml(item.title)}</title><link href="${xml(item.url)}"/>
 <updated>${item.date_modified}</updated><published>${item.date_published}</published>
 <author><name>${xml(author.name)}</name><uri>${xml(item.authors[0].url)}</uri></author>${tags(item, true)}
 <content type="html">${xml(item.content_html)}</content></entry>`,
   )
   .join('\n')}
 </feed>`,
    'application/atom+xml',
  )
}
