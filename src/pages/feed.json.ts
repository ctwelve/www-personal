import type { APIRoute } from 'astro'
import { feedItems } from '../lib/feeds'
import { siteName, description } from '../lib/blog'
export const GET: APIRoute = async ({ site }) =>
  Response.json({
    version: 'https://jsonfeed.org/version/1.1',
    title: siteName,
    home_page_url: site!.origin,
    feed_url: new URL('/feed.json', site).href,
    description,
    items: await feedItems(site!),
  })
