import { test, expect } from '@playwright/test'
import { getPayload } from 'payload'
import { mf2 } from 'microformats-parser'
import config from '../../src/payload.config'
import { textContent } from '../helpers/content'
import { login } from '../helpers/login'

const context = { disableRevalidate: true }

test('reusable tags reach public archives, metadata and every feed without leaking drafts', async ({
  page,
}) => {
  const payload = await getPayload({ config, key: 'tags.e2e.spec' })
  const tag = await payload.create({
    collection: 'tags',
    context,
    data: { name: 'Code & "craft"', slug: 'code-craft', description: 'Notes about making things.' },
  })
  const otherTag = await payload.create({
    collection: 'tags',
    context,
    data: { name: 'Unrelated', slug: 'unrelated-tag' },
  })
  const entries: number[] = []
  try {
    for (const [slug, status, tags, publishedAt] of [
      ['tagged-entry', 'published', [tag.id], '2026-01-01T00:00:00Z'],
      ['tagged-draft', 'draft', [tag.id], undefined],
      ['tagged-future', 'published', [tag.id], '2099-01-01T00:00:00Z'],
      ['unrelated-entry', 'published', [otherTag.id], '2026-01-01T00:00:00Z'],
    ] as const) {
      const entry = await payload.create({
        collection: 'blog',
        context,
        data: {
          title: slug,
          slug,
          _status: status,
          tags: [...tags],
          publishedAt,
          content: textContent('A tagged entry.'),
        },
      })
      entries.push(entry.id)
    }
    const forbidden = await page.request.post('http://localhost:3000/api/tags', {
      data: { name: 'Anonymous tag' },
    })
    expect(forbidden.status()).toBe(403)
    await page.goto('http://localhost:3000/blog/tagged-entry')
    const tags = page.getByRole('navigation', { name: 'Entry tags' })
    await expect(tags.getByRole('link', { name: tag.name })).toHaveAttribute(
      'href',
      '/blog/tag/code-craft',
    )
    await expect(page.locator('meta[property="article:tag"]')).toHaveAttribute('content', tag.name)
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText())
    expect(schema.keywords).toEqual([tag.name])
    const entry = mf2(await page.content(), { baseUrl: page.url() }).items.find((item) =>
      item.type?.includes('h-entry'),
    )
    expect(entry?.properties.category).toContain(tag.name)
    await tags.getByRole('link', { name: tag.name }).click()
    await expect(page.getByRole('heading', { name: tag.name, exact: true })).toBeVisible()
    await expect(page.getByText(tag.description!)).toBeVisible()
    await expect(page.getByRole('link', { name: 'tagged-entry', exact: true })).toBeVisible()
    for (const name of ['tagged-draft', 'tagged-future', 'unrelated-entry']) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveCount(0)
    }
    expect((await page.goto('http://localhost:3000/blog/tag/no-such-tag'))?.status()).toBe(404)
    expect((await page.goto('http://localhost:3000/blog/tag/code-craft?page=2'))?.status()).toBe(
      404,
    )
    const json = await (await page.request.get('http://localhost:3000/feed.json')).json()
    expect(
      json.items.find((item: { title: string }) => item.title === 'tagged-entry').tags,
    ).toEqual([tag.name])
    for (const path of ['feed.xml', 'feed.atom']) {
      const xml = await (await page.request.get(`http://localhost:3000/${path}`)).text()
      expect(xml).toContain('Code &amp; &quot;craft&quot;')
      expect(xml).not.toContain('tagged-draft')
      expect(xml).not.toContain('tagged-future')
      const parsed = await page.evaluate((xml) => {
        const doc = new DOMParser().parseFromString(xml, 'application/xml')
        return {
          errors: doc.querySelectorAll('parsererror').length,
          categories: Array.from(doc.querySelectorAll('category')).map(
            (c) => c.getAttribute('term') || c.textContent,
          ),
        }
      }, xml)
      expect(parsed.errors).toBe(0)
      expect(parsed.categories).toContain(tag.name)
    }
    await payload.update({
      collection: 'tags',
      id: tag.id,
      context,
      data: { name: 'Renamed topic', description: null },
    })
    await page.goto('http://localhost:3000/blog/tag/code-craft')
    await expect(page.getByRole('heading', { name: 'Renamed topic', exact: true })).toBeVisible()
    await expect(page.getByText('Notes about making things.')).toHaveCount(0)
    await page.goto('http://localhost:3000/blog/tagged-entry')
    await expect(
      page
        .getByRole('navigation', { name: 'Entry tags' })
        .getByRole('link', { name: 'Renamed topic' }),
    ).toBeVisible()
    await payload.delete({ collection: 'tags', id: tag.id, context })
    await page.reload()
    await expect(page.getByRole('navigation', { name: 'Entry tags' })).toHaveCount(0)
  } finally {
    await payload.delete({ collection: 'blog', where: { id: { in: entries } }, context })
    await payload.delete({
      collection: 'tags',
      where: { id: { in: [tag.id, otherTag.id] } },
      context,
    })
    await payload.destroy()
  }
})

test('an editor can create a reusable tag in the CMS', async ({ page }) => {
  const payload = await getPayload({ config, key: 'tags-admin.e2e.spec' })
  const credentials = { email: 'tags-editor@example.test', password: 'local-tags-test-password' }
  const user = await payload.create({ collection: 'users', data: credentials })
  let draftID: number | undefined
  try {
    await login({ page, user: credentials })
    await page.goto('http://localhost:3000/admin/collections/tags/create')
    await page.locator('input[name="name"]').fill('Editor-created tag')
    await page.locator('textarea[name="description"]').fill('A description written in the CMS.')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(page).toHaveURL(/\/admin\/collections\/tags\/\d+/)
    const tags = await payload.find({
      collection: 'tags',
      where: { name: { equals: 'Editor-created tag' } },
    })
    expect(tags.docs[0]?.slug).toBe('editor-created-tag')
    await page.goto('http://localhost:3000/admin/collections/blog/create')
    await page.getByRole('button', { name: 'Meta', exact: true }).click()
    draftID = Number(new URL(page.url()).pathname.split('/').at(-1))
    await expect(page.locator('#field-tags')).toBeVisible()
    await page.locator('#field-tags').getByRole('combobox').fill('Editor-created tag')
    await page.getByRole('option', { name: 'Editor-created tag', exact: true }).click()
    await expect
      .poll(async () => {
        const entry = await payload.findByID({
          collection: 'blog',
          id: draftID!,
          draft: true,
          depth: 0,
        })
        return entry.tags
      })
      .toContain(tags.docs[0].id)
  } finally {
    if (draftID) await payload.delete({ collection: 'blog', id: draftID, context })
    await payload.delete({
      collection: 'tags',
      where: { slug: { equals: 'editor-created-tag' } },
      context,
    })
    await payload.delete({ collection: 'users', id: user.id, context })
    await payload.destroy()
  }
})
