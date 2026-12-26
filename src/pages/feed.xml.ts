import type { APIRoute } from 'astro'
import { rss, feedItems } from '../lib/feeds'
export const GET: APIRoute = async ({ site }) => rss(site!, await feedItems(site!))
