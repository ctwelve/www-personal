import type { Metadata } from 'next'

import type { Media, Page, BlogEntry, Config } from '../payload-types'

import { mergeOpenGraph } from './mergeOpenGraph'
import { getServerSideURL } from './getURL'
import { getDocumentURL } from './getDocumentURL'
import { siteName, siteDescription } from './site'

const getImageURL = (image?: Media | Config['db']['defaultIDType'] | null) => {
  const serverUrl = getServerSideURL()

  let url: string | undefined

  if (image && typeof image === 'object' && 'url' in image) {
    const ogUrl = image.sizes?.og?.url

    const source = ogUrl || image.url
    if (source) url = new URL(source, serverUrl).href
  }

  return url
}

export const generateMeta = async (args: {
  doc: Partial<Page> | Partial<BlogEntry> | null
  collection?: 'blog' | 'pages'
}): Promise<Metadata> => {
  const { doc, collection = 'pages' } = args

  const ogImage = getImageURL(doc?.meta?.image)

  const title =
    doc?.meta?.title && doc.meta.title !== 'Payload Website Template'
      ? doc.meta.title
      : doc?.title
        ? `${doc.title} | ${siteName}`
        : siteName

  return {
    description: doc?.meta?.description || siteDescription,
    openGraph: mergeOpenGraph({
      description: doc?.meta?.description || siteDescription,
      images: ogImage
        ? [
            {
              url: ogImage,
            },
          ]
        : undefined,
      title,
      url: getDocumentURL(collection, doc?.slug),
    }),
    title,
  }
}
