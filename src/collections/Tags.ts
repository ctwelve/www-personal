import { slugField, type CollectionConfig } from 'payload'
import { revalidatePath, revalidateTag } from 'next/cache'
import { anyone } from '@/access/anyone'
import { authenticated } from '@/access/authenticated'

export const Tags: CollectionConfig = {
  slug: 'tags',
  access: {
    create: authenticated,
    read: anyone,
    update: authenticated,
    delete: authenticated,
  },
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'slug', 'updatedAt'] },
  // Shared taxonomy has no independent draft/publish lifecycle.
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'description', type: 'textarea' },
    slugField({ useAsSlug: 'name', position: undefined }),
  ],
  hooks: {
    afterChange: [
      ({ doc, req: { context } }) => {
        if (!context.disableRevalidate) {
          revalidatePath('/blog', 'layout')
          revalidateTag('blog-content', 'max')
        }
        return doc
      },
    ],
    afterDelete: [
      ({ doc, req: { context } }) => {
        if (!context.disableRevalidate) {
          revalidatePath('/blog', 'layout')
          revalidateTag('blog-content', 'max')
        }
        return doc
      },
    ],
  },
}
