import { Rss } from 'lucide-react'
import Link from 'next/link'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { notFound } from 'next/navigation'
import { CollectionArchive } from '@/components/CollectionArchive'
import { blogPageSize, blogSort, publishedBlogWhere } from './published'

export async function BlogListing({
  title,
  description,
  where,
  page = '1',
  path = '/blog',
}: {
  title: string
  description?: string | null
  where?: Where
  page?: string
  path?: string
}) {
  if (!/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page))) notFound()
  const payload = await getPayload({ config })
  const entries = await payload.find({
    collection: 'blog',
    where: { and: [publishedBlogWhere(), ...(where ? [where] : [])] },
    draft: false,
    overrideAccess: false,
    sort: blogSort,
    limit: blogPageSize,
    page: Number(page),
    depth: 2,
  })
  if (Number(page) > Math.max(1, entries.totalPages)) notFound()
  const pageURL = (number: number) =>
    path === '/blog'
      ? number === 1
        ? '/blog'
        : `/blog/page/${number}`
      : number === 1
        ? path
        : `${path}?page=${number}`
  return (
    <main className="h-feed container blog-listing">
      <div className="listing-header">
        <span className="eyebrow">The journal</span>
        <h1 className="p-name">{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <nav aria-label="Blog navigation" className="listing-toolbar">
        <Link href="/blog">All entries</Link>
        <a className="inline-flex items-center gap-2" href="/feed.xml">
          <Rss size={14} aria-hidden="true" className="shrink-0" />
          RSS
        </a>
        <a className="inline-flex items-center gap-2" href="/feed.atom">
          <Rss size={14} aria-hidden="true" className="shrink-0" />
          Atom
        </a>
        <a className="inline-flex items-center gap-2" href="/feed.json">
          <Rss size={14} aria-hidden="true" className="shrink-0" />
          JSON Feed
        </a>
      </nav>
      {!entries.totalDocs ? (
        <p>No published entries yet.</p>
      ) : (
        <CollectionArchive blog={entries.docs} />
      )}
      {entries.totalPages > 1 && (
        <nav aria-label="Pagination" className="flex gap-6 mt-8">
          {Number(page) > 1 && (
            <Link rel="prev" href={pageURL(Number(page) - 1)}>
              Previous
            </Link>
          )}
          <span>
            Page {page} of {entries.totalPages}
          </span>
          {Number(page) < entries.totalPages && (
            <Link rel="next" href={pageURL(Number(page) + 1)}>
              Next
            </Link>
          )}
        </nav>
      )}
    </main>
  )
}
