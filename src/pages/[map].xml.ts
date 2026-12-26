import type { APIRoute } from 'astro'
import { xml, xmlResponse } from '../lib/feeds'
import { archives, postPath, publishedPosts } from '../lib/blog'

const maps = ['blog-sitemap', 'pages-sitemap']
export function getStaticPaths() {
  return ['sitemap', ...maps].map((map) => ({ params: { map } }))
}
export const GET: APIRoute = async ({ params, site }) => {
  const ns = 'http://www.sitemaps.org/schemas/sitemap/0.9'
  const loc = (path: string) => '<loc>' + xml(new URL(path, site).href) + '</loc>'
  if (params.map === 'sitemap') {
    return xmlResponse(
      `<sitemapindex xmlns="${ns}">${maps.map((map) => '<sitemap>' + loc('/' + map + '.xml') + '</sitemap>').join('')}</sitemapindex>`,
    )
  }
  const posts = await publishedPosts()
  const essays = Object.keys(import.meta.glob('./codex-corner/*.md')).map(
    (path) => path.slice(1, -3) + '/',
  )
  const urls =
    params.map === 'blog-sitemap'
      ? posts.map(
          (post) =>
            `<url>${loc(postPath(post))}<lastmod>${(post.data.updated ?? post.data.pubDate).toISOString()}</lastmod></url>`,
        )
      : ['/', '/search/', '/codex-corner/', ...essays, ...archives(posts).map((a) => a.path)].map(
          (path) => '<url>' + loc(path) + '</url>',
        )
  return xmlResponse(`<urlset xmlns="${ns}">${urls.join('\n')}</urlset>`)
}
