import { test, expect } from '@playwright/test'
import { getPayload } from 'payload'
import config from '../../src/payload.config'

test('a published blog entry is discoverable at its new public address', async ({ page }) => {
  const payload = await getPayload({ config })
  const entry = await payload.create({
    collection: 'blog',
    context: { disableRevalidate: true },
    data: {
      title: 'The first real entry',
      slug: 'the-first-real-entry',
      _status: 'published',
      content: {
        root: {
          type: 'root',
          version: 1,
          direction: 'ltr',
          format: '',
          indent: 0,
          children: [
            {
              type: 'paragraph',
              version: 1,
              direction: 'ltr',
              format: '',
              indent: 0,
              children: [
                {
                  type: 'text',
                  version: 1,
                  text: 'Hello from the new blog.',
                  format: 0,
                  detail: 0,
                  mode: 'normal',
                  style: '',
                },
              ],
            },
          ],
        },
      },
    },
  })
  try {
    await page.goto('http://localhost:3000/blog')
    await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'The first real entry' }).click()
    await expect(page).toHaveURL('http://localhost:3000/blog/the-first-real-entry')
    await expect(page.getByText('Hello from the new blog.')).toBeVisible()
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      'content',
      'http://localhost:3000/blog/the-first-real-entry',
    )
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
      'href',
      'http://localhost:3000/blog/the-first-real-entry',
    )
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
    const schema = JSON.parse(
      (await page.locator('script[type="application/ld+json"]').textContent()) || '{}',
    )
    expect(schema['@type']).toBe('BlogPosting')
    expect(schema.headline).toBe('The first real entry | cTwelve.net')
    await expect(page).toHaveTitle('The first real entry | cTwelve.net')
    const sitemap = await page.request.get('http://localhost:3000/blog-sitemap.xml')
    expect(await sitemap.text()).toContain(
      '<loc>http://localhost:3000/blog/the-first-real-entry</loc>',
    )
    const legacy = await page.goto('http://localhost:3000/posts')
    expect(legacy?.status()).toBe(404)
  } finally {
    await payload.delete({ collection: 'blog', id: entry.id, context: { disableRevalidate: true } })
    await payload.destroy()
  }
})
