import type { APIRoute } from 'astro'
import { atom, feedItems } from '../lib/feeds'
export const GET: APIRoute = async ({ site }) => atom(site!, await feedItems(site!))
