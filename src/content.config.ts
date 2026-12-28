import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'

const blog = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string().min(1),
        description: z.string().min(1),
        pubDate: z.coerce.date(),
        updated: z.coerce.date().optional(),
        draft: z.boolean().default(false),
        feedId: z.url().optional(),
        pageTitle: z.string().optional(),
        category: z.string().min(1).optional(),
        tags: z.array(z.string().min(1)).default([]),
        image: image().optional(),
        alt: z.string().optional(),
        imageCredit: z
          .object({ text: z.string().min(1), source: z.string().min(1), url: z.httpUrl() })
          .optional(),
        position: z.string().default('50% 50%'),
      })
      .refine((data) => !data.image || !!data.alt, 'Give the article image a text alternative.'),
})
export const collections = { blog }
