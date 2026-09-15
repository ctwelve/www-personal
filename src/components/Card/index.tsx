import { cn } from '@/utilities/ui'
import Link from 'next/link'
import React, { Fragment } from 'react'
import { ArrowUpRight } from 'lucide-react'
import type { BlogEntry } from '@/payload-types'
import { Media } from '@/components/Media'

export type CardPostData = Pick<BlogEntry, 'slug' | 'categories' | 'meta' | 'title'> &
  Partial<Pick<BlogEntry, 'publishedAt' | 'updatedAt' | 'populatedAuthors' | 'heroImage'>>

export const Card: React.FC<{
  alignItems?: 'center'
  className?: string
  doc?: CardPostData
  relationTo?: 'blog'
  showCategories?: boolean
  title?: string
}> = ({ className, doc, relationTo = 'blog', showCategories, title: titleFromProps }) => {
  const { slug, categories, meta, title, publishedAt, updatedAt, populatedAuthors, heroImage } =
    doc || {}
  const description = meta?.description?.replace(/\s/g, ' ')
  const image = heroImage || meta?.image
  const href = `/${relationTo}/${encodeURIComponent(slug || '')}`
  return (
    <article className={cn('h-entry journal-card', className)}>
      {image && typeof image === 'object' && (
        <div className="journal-image">
          <Media
            resource={image}
            fill
            pictureClassName="absolute inset-0"
            imgClassName="object-cover"
            size="(max-width: 700px) 100vw, 560px"
          />
        </div>
      )}
      <div className="journal-card-body">
        {showCategories && (
          <div className="eyebrow">
            {categories?.map((category, index) =>
              typeof category === 'object' && category !== null ? (
                <Fragment key={category.id}>
                  {index > 0 && ' / '}
                  <Link
                    className="p-category"
                    href={`/blog/category/${encodeURIComponent(category.slug || '')}`}
                  >
                    {category.title}
                  </Link>
                </Fragment>
              ) : null,
            )}
          </div>
        )}
        <h3 className="p-name">
          <Link className="u-url" href={href}>
            {titleFromProps || title}
          </Link>
        </h3>
        {description && <p className="p-summary">{description}</p>}
        <div className="journal-meta">
          {publishedAt && (
            <Link
              href={`/blog/archive/${new Date(publishedAt).toISOString().slice(0, 7).replace('-', '/')}`}
            >
              <time className="dt-published" dateTime={publishedAt}>
                {new Date(publishedAt).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </time>
            </Link>
          )}
          {updatedAt && (
            <time className="dt-updated sr-only" dateTime={updatedAt}>
              {updatedAt}
            </time>
          )}
          {populatedAuthors
            ?.filter((author) => author.name)
            .map((author) => (
              <Link className="p-author h-card" key={author.id} href={`/blog/author/${author.id}`}>
                <span className="p-name">{author.name}</span>
              </Link>
            ))}
        </div>
        <Link
          className="text-link read-entry"
          href={href}
          aria-label={`Read ${titleFromProps || title}`}
        >
          Read entry <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
