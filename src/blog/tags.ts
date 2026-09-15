import type { BlogEntry, Tag } from '@/payload-types'

export const populatedTags = (tags: BlogEntry['tags']) =>
  (tags || []).filter((tag): tag is Tag => typeof tag === 'object' && tag !== null)

export const tagNames = (tags: BlogEntry['tags']) => [
  ...new Set(populatedTags(tags).map((tag) => tag.name)),
]

export const tagPath = (slug: string) => `/blog/tag/${encodeURIComponent(slug)}`
