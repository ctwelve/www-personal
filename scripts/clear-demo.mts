import { readFile, writeFile } from 'node:fs/promises'
import { getPayload, type Where } from 'payload'
import { list, del } from '@vercel/blob'

// This one-off cleanup deletes the exact objects captured in the plan. Do not let
// the current adapter reconstruct paths for uploads created before media/.
const blobToken = process.env.BLOB_READ_WRITE_TOKEN
process.env.BLOB_READ_WRITE_TOKEN = ''
const { default: configPromise } = await import('../src/payload.config')
const config = await configPromise
process.env.BLOB_READ_WRITE_TOKEN = blobToken
const mediaConfig = config.collections.find(({ slug }) => slug === 'media')
if (mediaConfig && typeof mediaConfig.upload === 'object')
  mediaConfig.upload.disableLocalStorage = true

type DemoCollection = 'pages' | 'blog' | 'media' | 'categories'
type BlobObject = { url: string; uploadedAt: string }
type Entry = {
  collection: DemoCollection
  id: number
  updatedAt: string
  label: string
  blobs?: BlobObject[]
}
type Plan = { database: string; entries: Entry[]; storageAlreadyPurged?: boolean }

const [mode, filename, ...options] = process.argv.slice(2)
const storageAlreadyPurged = options.includes('--storage-already-purged')
if (
  !['--plan', '--apply'].includes(mode) ||
  !filename ||
  options.some((option) => option !== '--storage-already-purged')
) {
  throw new Error('Usage: clear-demo.mts (--plan | --apply) plan.json [--storage-already-purged]')
}
const connection = new URL(process.env.POSTGRES_URL || '')
if (
  !['localhost', '127.0.0.1'].includes(connection.hostname) &&
  process.env.NODE_ENV !== 'production'
) {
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

async function mediaObjects(id: number): Promise<BlobObject[]> {
  // Explicit operator attestation: storage was purged separately. This mode
  // deletes database records only and makes no Blob API calls.
  if (storageAlreadyPurged) return []
  if (!blobToken) throw new Error('Blob credentials are required to plan stored media deletion.')
  const doc = await payload.findByID({ collection: 'media', id, depth: 0 })
  if (!doc.filename) return []
  const dot = doc.filename.lastIndexOf('.')
  const stem = doc.filename.slice(0, dot)
  const extension = doc.filename.slice(dot)
  const objects: BlobObject[] = []
  // Old derivative columns can disappear in a schema migration. Enumerate only
  // this exact demo filename and its generated width-by-height variants.
  for (const folder of ['', ['media', doc.prefix].filter(Boolean).join('/') + '/']) {
    const result = await list({ token: blobToken, prefix: `${folder}${stem}`, limit: 1000 })
    if (result.hasMore)
      throw new Error('Unexpectedly many matching demo objects; inspect storage first.')
    for (const blob of result.blobs) {
      const name = blob.pathname.slice(folder.length)
      const suffix = name.slice(stem.length, -extension.length)
      if (
        name.startsWith(stem) &&
        name.endsWith(extension) &&
        (suffix === '' || /^-\d+x\d+$/.test(suffix))
      ) {
        objects.push({ url: blob.url, uploadedAt: blob.uploadedAt.toISOString() })
      }
    }
  }

  return objects.sort((a, b) => a.url.localeCompare(b.url))
}

async function referencedByRetainedContent(entries: Entry[]): Promise<Entry[]> {
  const retained: unknown[] = []
  for (const collection of ['pages', 'blog', 'media'] as const) {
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
          label:
            ('title' in doc ? doc.title : undefined) ||
            ('filename' in doc ? doc.filename : undefined) ||
            String(doc.id),
        })
      }
    }
    const retainedAssets = await referencedByRetainedContent(entries)
    const removable = entries.filter((entry) => !retainedAssets.includes(entry))
    for (const entry of removable) {
      if (entry.collection === 'media') entry.blobs = await mediaObjects(entry.id)
    }
    await writeFile(
      filename,
      JSON.stringify(
        { database, entries: removable, storageAlreadyPurged } satisfies Plan,
        null,
        2,
      ) + '\n',
      { flag: 'wx' },
    )
    console.log(
      `Planned ${removable.length} demo records; retained ${retainedAssets.length} assets used by other content. Review ${filename} before applying it.`,
    )
  } else {
    const plan: Plan = JSON.parse(await readFile(filename, 'utf8'))
    if (plan.database !== database || !Array.isArray(plan.entries))
      throw new Error('The plan does not match this database.')
    if (Boolean(plan.storageAlreadyPurged) !== storageAlreadyPurged)
      throw new Error('The storage cleanup mode must match the reviewed plan.')
    if (storageAlreadyPurged && plan.entries.some((entry) => entry.blobs?.length))
      throw new Error('A database-only plan must not contain Blob deletions.')
    if (
      plan.entries.some((entry) => entry.collection === 'media') &&
      !blobToken &&
      !storageAlreadyPurged
    ) {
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
      if (
        entry.collection === 'media' &&
        JSON.stringify(await mediaObjects(entry.id)) !== JSON.stringify(entry.blobs)
      ) {
        throw new Error('Stored media changed or the Blob store differs; generate a fresh plan.')
      }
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
        if (entry.blobs?.length)
          await del(
            entry.blobs.map(({ url }) => url),
            { token: blobToken },
          )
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
