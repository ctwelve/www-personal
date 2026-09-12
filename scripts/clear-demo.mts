import { readFile, writeFile } from 'node:fs/promises'
import { getPayload, type Where } from 'payload'
import config from '../src/payload.config'

type DemoCollection = 'pages' | 'blog' | 'media' | 'categories'
type Entry = { collection: DemoCollection; id: number; updatedAt: string; label: string }
type Plan = { database: string; entries: Entry[] }

const [mode, filename] = process.argv.slice(2)
if (!['--plan', '--apply'].includes(mode) || !filename) {
  throw new Error('Usage: clear-demo.mts --plan plan.json | --apply plan.json')
}
const connection = new URL(process.env.POSTGRES_URL || '')
if (!['localhost', '127.0.0.1'].includes(connection.hostname) && process.env.NODE_ENV !== 'production') {
  throw new Error('Use NODE_ENV=production to prevent schema push against a remote database.')
}
const database = `${connection.hostname}:${connection.port}${connection.pathname}`
const selectors: Record<DemoCollection, Where> = {
  pages: {
    or: [
      { and: [{ slug: { equals: 'home' } }, { title: { equals: 'Home' } }] },
      { and: [{ slug: { equals: 'contact' } }, { title: { equals: 'Contact' } }] },
    ],
  },
  blog: {
    slug: { in: ['digital-horizons', 'global-gaze', 'dollar-and-sense-the-financial-forecast'] },
  },
  media: {
    filename: {
      in: ['image-post1.webp', 'image-post2.webp', 'image-post3.webp', 'image-hero1.webp'],
    },
  },
  categories: {
    title: { in: ['Technology', 'News', 'Finance', 'Design', 'Software', 'Engineering'] },
  },
}
const payload = await getPayload({ config })
const context = { disableRevalidate: true }

function references(value: unknown, entry: Entry): boolean {
  if (!value || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.some((child) => references(child, entry))
  const object = value as Record<string, unknown>
  const matches = (candidate: unknown): boolean =>
    candidate === entry.id ||
    (!!candidate && typeof candidate === 'object' && 'id' in candidate && candidate.id === entry.id)
  if (object.relationTo === entry.collection && matches(object.value)) return true
  if (
    entry.collection === 'media' &&
    ['image', 'heroImage', 'media', 'poster'].some((key) => matches(object[key]))
  )
    return true
  if (
    entry.collection === 'categories' &&
    Array.isArray(object.categories) &&
    object.categories.some(matches)
  )
    return true
  return Object.values(object).some((child) => references(child, entry))
}

async function referencedByRetainedContent(entries: Entry[]): Promise<Entry[]> {
  const retained: unknown[] = []
  for (const collection of ['pages', 'blog'] as const) {
    for (const draft of [false, true]) {
      const result = await payload.find({ collection, draft, depth: 0, pagination: false })
      retained.push(
        ...result.docs.filter(
          (doc) => !entries.some((entry) => entry.collection === collection && entry.id === doc.id),
        ),
      )
    }
  }
  return entries.filter(
    (entry) =>
      ['media', 'categories'].includes(entry.collection) &&
      retained.some((doc) => references(doc, entry)),
  )
}

try {
  if (mode === '--plan') {
    const entries: Entry[] = []
    for (const collection of Object.keys(selectors) as DemoCollection[]) {
      const result = await payload.find({
        collection,
        where: selectors[collection],
        depth: 0,
        pagination: false,
        draft: true,
      })
      for (const doc of result.docs) {
        entries.push({
          collection,
          id: doc.id,
          updatedAt: doc.updatedAt,
          label: 'title' in doc ? doc.title : doc.filename || String(doc.id),
        })
      }
    }
    const retainedAssets = await referencedByRetainedContent(entries)
    const removable = entries.filter((entry) => !retainedAssets.includes(entry))
    await writeFile(
      filename,
      JSON.stringify({ database, entries: removable } satisfies Plan, null, 2) + '\n',
      { flag: 'wx' },
    )
    console.log(
      `Planned ${removable.length} demo records; retained ${retainedAssets.length} assets used by other content. Review ${filename} before applying it.`,
    )
  } else {
    const plan: Plan = JSON.parse(await readFile(filename, 'utf8'))
    if (plan.database !== database || !Array.isArray(plan.entries))
      throw new Error('The plan does not match this database.')
    if (plan.entries.some((entry) => entry.collection === 'media') && !process.env.BLOB_READ_WRITE_TOKEN) {
      throw new Error('Blob credentials are required to delete stored demo media.')
    }
    for (const entry of plan.entries) {
      if (!(entry.collection in selectors) || !Number.isInteger(entry.id))
        throw new Error('Invalid planned record.')
      const result = await payload.find({
        collection: entry.collection,
        where: { and: [selectors[entry.collection], { id: { equals: entry.id } }] },
        depth: 0,
        draft: true,
      })
      const doc = result.docs[0]
      if (!doc || doc.updatedAt !== entry.updatedAt)
        throw new Error(
          `Planned ${entry.collection}/${entry.id} has changed; generate a fresh plan.`,
        )
    }
    if ((await referencedByRetainedContent(plan.entries)).length) {
      throw new Error(
        'Planned assets are now referenced by retained content; generate a fresh plan.',
      )
    }

    // Keep global settings, removing only links to planned demo documents and template links.
    for (const slug of ['header', 'footer'] as const) {
      const global = await payload.findGlobal({ slug, depth: 0 })
      const navItems = global.navItems
        ?.filter(({ link }) => {
          if (link.type === 'reference' && link.reference) {
            const reference = link.reference
            const id = typeof reference.value === 'object' ? reference.value.id : reference.value
            return !plan.entries.some(
              (entry) => entry.collection === reference.relationTo && entry.id === id,
            )
          }
          return ![
            'https://payloadcms.com/',
            'https://github.com/payloadcms/payload/tree/3.x/templates/website',
          ].includes(link.url || '')
        })
        .map((item) =>
          item.link.url === '/posts'
            ? { ...item, link: { ...item.link, label: 'Blog', url: '/blog' } }
            : item,
        )
      await payload.updateGlobal({ slug, data: { navItems }, context })
    }

    // Delete referring content first. Payload's normal deletion path removes versions,
    // search records, and media derivatives through the configured collection hooks.
    for (const collection of ['pages', 'blog', 'categories', 'media'] as const) {
      for (const entry of plan.entries.filter((entry) => entry.collection === collection)) {
        await payload.delete({ collection, id: entry.id, context })
        console.log(`Deleted ${collection}/${entry.id}: ${entry.label}`)
      }
    }
    console.log(
      'Demo cleanup complete. Redeploy to refresh cached public pages. User accounts, forms, submissions, and service configuration were preserved.',
    )
  }
} finally {
  await payload.destroy()
}
