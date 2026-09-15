import React from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { BlogEntry } from '@/payload-types'
import { Media } from '@/components/Media'

const dateLabel = (value: string) =>
  new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value))

export const BlogHero: React.FC<{ post: BlogEntry }> = ({ post }) => {
  const { categories, heroImage, populatedAuthors, publishedAt, updatedAt, slug, title } = post
  return (
    <>
      <div className="container article-heading">
        <Link className="article-back" href="/blog">
          <ArrowLeft size={15} aria-hidden="true" /> Back to the journal
        </Link>
        <div className="eyebrow">
          {categories
            ?.filter((category) => typeof category === 'object' && category !== null)
            .map((category, index) => (
              <React.Fragment key={category.id}>
                {index > 0 && ' / '}
                <Link
                  className="p-category"
                  href={`/blog/category/${encodeURIComponent(category.slug || '')}`}
                >
                  {category.title}
                </Link>
              </React.Fragment>
            ))}
        </div>
        <h1 className="p-name">
          <Link className="u-url" href={`/blog/${encodeURIComponent(slug || '')}`}>
            {title}
          </Link>
        </h1>
        <div className="article-meta">
          {populatedAuthors
            ?.filter((author) => author.name)
            .map((author) => (
              <Link className="p-author h-card" key={author.id} href={`/blog/author/${author.id}`}>
                <span className="p-name">{author.name}</span>
              </Link>
            ))}
          {publishedAt && (
            <Link
              href={`/blog/archive/${new Date(publishedAt).toISOString().slice(0, 7).replace('-', '/')}`}
            >
              <time className="dt-published" dateTime={publishedAt}>
                {dateLabel(publishedAt)}
              </time>
            </Link>
          )}
          {updatedAt && (
            <span className={publishedAt?.slice(0, 10) === updatedAt.slice(0, 10) ? 'sr-only' : ''}>
              Updated{' '}
              <time className="dt-updated" dateTime={updatedAt}>
                {dateLabel(updatedAt)}
              </time>
            </span>
          )}
        </div>
      </div>
      {heroImage && typeof heroImage === 'object' && (
        <div className="container article-image">
          <Media priority resource={heroImage} size="(max-width: 1200px) 100vw, 1104px" />
        </div>
      )}
    </>
  )
}
