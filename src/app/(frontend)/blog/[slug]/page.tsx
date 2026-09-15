import { Rss } from 'lucide-react'
import type { Metadata } from 'next'

import { RelatedEntries } from '@/blocks/RelatedEntries/Component'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import React, { cache } from 'react'
import Link from 'next/link'
import RichText from '@/components/RichText'

import type { BlogEntry } from '@/payload-types'

import { References } from '@/webmentions/References'
import { BlogHero } from '@/heros/BlogHero'
import { articleSchema, serializeSchema } from '@/utilities/publishingMetadata'
import { getDocumentURL } from '@/utilities/getDocumentURL'
import { generateMeta } from '@/utilities/generateMeta'
import { LivePreviewListener } from '@/components/LivePreviewListener'
import { populatedTags, tagPath } from '@/blog/tags'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })
  const blog = await payload.find({
    collection: 'blog',
    draft: false,
    limit: 1000,
    overrideAccess: false,
    pagination: false,
    select: {
      slug: true,
    },
  })

  const params = blog.docs.map(({ slug }) => {
    return { slug }
  })

  return params
}

type Args = {
  params: Promise<{
    slug?: string
  }>
}

function decodeSlug(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    notFound()
  }
}

export default async function BlogEntry({ params: paramsPromise }: Args) {
  const { isEnabled: draft } = await draftMode()
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeSlug(slug)
  const url = '/blog/' + encodeURIComponent(decodedSlug)
  const post = await queryBlogEntryBySlug({ slug: decodedSlug })

  if (!post) return <PayloadRedirects url={url} />

  return (
    <article className="h-entry">
      {!draft && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeSchema(articleSchema(post)) }}
        />
      )}
      <link rel="webmention" href="/webmention" />

      {/* Allows redirects for valid pages too */}
      <PayloadRedirects disableNotFound url={url} />

      {draft && <LivePreviewListener />}

      <BlogHero post={post} />

      <div className="container article-body">
        <RichText className="e-content mx-auto" data={post.content} enableGutter={false} />
        {populatedTags(post.tags).length > 0 && (
          <nav aria-label="Entry tags" className="article-tags">
            <span>Tags</span>
            {populatedTags(post.tags).map((tag) => (
              <Link key={tag.id} className="p-category" rel="tag" href={tagPath(tag.slug)}>
                {tag.name}
              </Link>
            ))}
          </nav>
        )}
        {!draft && <References target={post.id} />}
        <div className="article-end">
          <Link className="text-link" href="/blog">
            Back to the journal
          </Link>
          <a className="text-link" href="/feed.xml">
            <Rss size={16} aria-hidden="true" className="shrink-0" />
            Follow via RSS
          </a>
        </div>
        {post.relatedEntries && post.relatedEntries.length > 0 && (
          <RelatedEntries
            className="mt-12 max-w-[52rem] lg:grid lg:grid-cols-subgrid col-start-1 col-span-3 grid-rows-[2fr]"
            docs={post.relatedEntries.filter((post) => typeof post === 'object')}
          />
        )}
      </div>
    </article>
  )
}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug = '' } = await paramsPromise
  const decodedSlug = decodeSlug(slug)
  const post = await queryBlogEntryBySlug({ slug: decodedSlug })

  const metadata = await generateMeta({ doc: post, collection: 'blog' })
  if ((await draftMode()).isEnabled) {
    const payload = await getPayload({ config: configPromise })
    const published = post
      ? await payload.findByID({
          collection: 'blog',
          id: post.id,
          draft: false,
          overrideAccess: false,
          disableErrors: true,
        })
      : null
    metadata.robots = { index: false, follow: false }
    metadata.alternates = { canonical: published ? getDocumentURL('blog', published.slug) : null }
  }
  return metadata
}

const queryBlogEntryBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()

  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'blog',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
  })

  return result.docs?.[0] || null
})
