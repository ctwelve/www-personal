import type { Metadata } from 'next'
import { cache } from 'react'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import config from '@payload-config'
import { BlogListing } from '@/blog/Listing'
import { tagPath } from '@/blog/tags'
import { siteName } from '@/utilities/site'
import { getServerSideURL } from '@/utilities/getURL'

export const dynamic = 'force-dynamic'

type Args = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ page?: string }>
}

const findTag = cache(async (slug: string) => {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'tags',
    where: { slug: { equals: slug } },
    limit: 1,
    overrideAccess: false,
  })
  return result.docs[0] || notFound()
})

export default async function Page({ params, searchParams }: Args) {
  const tag = await findTag((await params).slug)
  return (
    <BlogListing
      title={tag.name}
      description={tag.description}
      path={tagPath(tag.slug)}
      where={{ tags: { equals: tag.id } }}
      page={(await searchParams).page}
    />
  )
}

export async function generateMetadata({ params, searchParams }: Args): Promise<Metadata> {
  const tag = await findTag((await params).slug)
  const { page } = await searchParams
  const url = new URL(tagPath(tag.slug), getServerSideURL())
  if (page && page !== '1') url.searchParams.set('page', page)
  return {
    title: `Tag: ${tag.name} | ${siteName}`,
    description: tag.description || undefined,
    alternates: { canonical: url.href },
    openGraph: {
      title: `Tag: ${tag.name} | ${siteName}`,
      description: tag.description || undefined,
      url: url.href,
      type: 'website',
    },
  }
}
