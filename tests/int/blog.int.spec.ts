// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

let payload: Payload

describe('Blog publishing', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  }, 60000)

  afterAll(async () => {
    await payload?.destroy()
  })

  it('publishes an entry through the blog collection and makes it publicly readable', async () => {
    const entry = await payload.create({
      collection: 'blog',
      context: { disableRevalidate: true },
      data: {
        title: 'A new beginning',
        slug: 'a-new-beginning',
        content: {
          root: {
            type: 'root',
            version: 1,
            children: [
              {
                type: 'paragraph',
                version: 1,
                children: [
                  {
                    type: 'text',
                    version: 1,
                    text: 'Welcome to the blog.',
                    format: 0,
                    detail: 0,
                    mode: 'normal',
                    style: '',
                  },
                ],
                direction: 'ltr',
                format: '',
                indent: 0,
              },
            ],
            direction: 'ltr',
            format: '',
            indent: 0,
          },
        },
        _status: 'published',
      },
    })
    try {
      const published = await payload.findByID({
        collection: 'blog',
        id: entry.id,
        overrideAccess: false,
      })
      expect(published.title).toBe('A new beginning')
      expect(published.slug).toBe('a-new-beginning')
    } finally {
      await payload.delete({
        collection: 'blog',
        id: entry.id,
        context: { disableRevalidate: true },
      })
    }
  })
})
