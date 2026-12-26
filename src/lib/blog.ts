import { getCollection, type CollectionEntry } from 'astro:content'

export const siteName = 'cTwelve.net'
export const description = 'The personal website of cTwelve.'
export const author = {
  name: 'Justin Croonenberghs',
  handle: 'TheCTwelve',
  path: '/blog/author/1/',
}
export type Post = CollectionEntry<'blog'>
export const postPath = (post: Post) => `/blog/${post.id}/`
export const datePath = (date: Date) =>
  `/blog/archive/${date.toISOString().slice(0, 7).replace('-', '/')}/`
export const labelPath = (type: 'tag' | 'category', name: string) => {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-|-$/g, '')
  if (!slug) throw new Error('Invalid archive label ' + name)
  return `/blog/${type}/${slug}/`
}
export const displayDate = (date: Date) =>
  date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
export const entryID = (post: Post, site: URL) =>
  post.data.feedId ?? new URL(postPath(post), site).href

export async function publishedPosts() {
  const now = new Date()
  const posts = await getCollection('blog', ({ data }) => !data.draft && data.pubDate <= now)
  return posts.sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf() || a.id.localeCompare(b.id),
  )
}
const tagNotes: Record<string, string> = {
  church: 'Churchy things!',
  adventures: 'Anything I do that is wildly out of the normal',
}
interface Archive {
  path: string
  title: string
  posts: Post[]
  description?: string
  pageTitle?: string
}
// Generate only archives that actually have entries. All dates use UTC, as do the feeds.
export function archives(posts: Post[]) {
  const indexes = new Map<string, Archive>()
  function add(path: string, title: string, post: Post, pageTitle?: string, description?: string) {
    const group = indexes.get(path) ?? { path, title, posts: [], pageTitle, description }
    if (group.title !== title) throw new Error('Ambiguous archive name ' + path)
    group.posts.push(post)
    indexes.set(path, group)
  }
  for (const post of posts) {
    const { pubDate, category, tags } = post.data
    const year = String(pubDate.getUTCFullYear())
    add('/blog/', 'Blog', post)
    add(author.path, author.name, post, 'Author archive')
    add('/blog/archive/' + year + '/', year, post, 'Date archive')
    add(
      datePath(pubDate),
      pubDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      post,
      'Date archive',
    )
    if (category)
      add(labelPath('category', category), category, post, 'Category: ' + category.toLowerCase())
    for (const tag of new Set(tags))
      add(labelPath('tag', tag), tag, post, 'Tag: ' + tag, tagNotes[tag])
  }
  const perPage = 12
  return Array.from(indexes.values()).flatMap((group) => {
    const pathFor = (number: number) =>
      number === 1 ? group.path : group.path + 'page/' + number + '/'
    const count = Math.ceil(group.posts.length / perPage)
    return Array.from({ length: count }, (_, i) => ({
      ...group,
      path: pathFor(i + 1),
      posts: group.posts.slice(i * perPage, (i + 1) * perPage),
      newer: i > 0 ? pathFor(i) : null,
      older: i + 1 < count ? pathFor(i + 2) : null,
    }))
  })
}
