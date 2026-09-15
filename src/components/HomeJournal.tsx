import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getPayload } from 'payload'
import config from '@payload-config'
import { publishedBlogWhere, blogSort } from '@/blog/published'
import { CollectionArchive } from '@/components/CollectionArchive'

export async function HomeJournal() {
  const payload = await getPayload({ config })
  const entries = await payload.find({
    collection: 'blog',
    where: publishedBlogWhere(),
    overrideAccess: false,
    draft: false,
    depth: 2,
    limit: 3,
    sort: blogSort,
  })
  return (
    <main className="container">
      <section className="home-intro">
        <div>
          <p className="eyebrow">Justin Croonenberghs / cTwelve</p>
          <h1>Notes from my corner of the web.</h1>
        </div>
        <div className="intro-copy">
          <p>A personal journal of software, ideas, and whatever else deserves a little space.</p>
          <Link className="text-link" href="/blog">
            Explore the journal <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
      <section className="home-journal h-feed" aria-labelledby="latest-heading">
        <div className="section-heading">
          <h2 id="latest-heading" className="p-name">
            Latest writing
          </h2>
          <Link className="text-link" href="/blog">
            All entries <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        {entries.docs.length ? (
          <CollectionArchive blog={entries.docs} />
        ) : (
          <p>The journal starts here. More soon.</p>
        )}
      </section>
    </main>
  )
}
