// @vitest-environment node
import { afterAll, beforeAll, expect, it } from 'vitest'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getPayload, type Payload } from 'payload'
import config from '@/payload.config'

let payload: Payload
beforeAll(async () => {
  payload = await getPayload({ config })
}, 60000)

it('removes media records after an operator-confirmed storage purge without a Blob token', async () => {
  const now = new Date().toISOString()
  const media = await payload.db.create({
    collection: 'media',
    data: { filename: 'image-post1.webp', mimeType: 'image/webp', createdAt: now, updatedAt: now },
  })
  const folder = mkdtempSync(join(tmpdir(), 'website-purged-cleanup-'))
  const manifest = join(folder, 'plan.json')
  const run = (mode: string, confirmed: boolean) =>
    execFileSync(
      process.execPath,
      [
        '--import=tsx/esm',
        'scripts/clear-demo.mts',
        mode,
        manifest,
        ...(confirmed ? ['--storage-already-purged'] : []),
      ],
      { env: { ...process.env, BLOB_READ_WRITE_TOKEN: '' }, stdio: 'pipe' },
    )
  try {
    expect(() => run('--plan', false)).toThrow()
    run('--plan', true)
    expect(() => run('--apply', false)).toThrow()
    expect((await payload.findByID({ collection: 'media', id: media.id })).filename).toBe(
      'image-post1.webp',
    )
    run('--apply', true)
    await expect(payload.findByID({ collection: 'media', id: media.id })).rejects.toMatchObject({
      status: 404,
    })
  } finally {
    await payload.delete({ collection: 'media', where: { id: { equals: media.id } } })
    rmSync(folder, { recursive: true, force: true })
  }
}, 60000)
afterAll(async () => {
  await payload?.destroy()
})

it('clears planned demo pages while preserving new content and user accounts', async () => {
  const demo = await payload.create({
    collection: 'pages',
    context: { disableRevalidate: true },
    data: {
      title: 'Contact',
      slug: 'contact',
      hero: { type: 'none' },
      layout: [{ blockType: 'content', columns: [] }],
    },
  })
  const real = await payload.create({
    collection: 'pages',
    context: { disableRevalidate: true },
    data: {
      title: 'My work',
      slug: 'my-work',
      hero: { type: 'none' },
      layout: [{ blockType: 'content', columns: [] }],
    },
  })
  const user = await payload.create({
    collection: 'users',
    data: { email: 'cleanup-owner@example.test', password: 'local-test-password', name: 'Owner' },
  })
  const folder = mkdtempSync(join(tmpdir(), 'website-cleanup-'))
  const manifest = join(folder, 'plan.json')
  try {
    execFileSync(
      process.execPath,
      ['--import=tsx/esm', 'scripts/clear-demo.mts', '--plan', manifest],
      { env: process.env },
    )
    expect((await payload.findByID({ collection: 'pages', id: demo.id })).title).toBe('Contact')
    execFileSync(
      process.execPath,
      ['--import=tsx/esm', 'scripts/clear-demo.mts', '--apply', manifest],
      { env: process.env },
    )
    await expect(payload.findByID({ collection: 'pages', id: demo.id })).rejects.toMatchObject({
      status: 404,
    })
    expect((await payload.findByID({ collection: 'pages', id: real.id })).title).toBe('My work')
    expect((await payload.findByID({ collection: 'users', id: user.id })).name).toBe('Owner')
  } finally {
    await payload.delete({
      collection: 'pages',
      where: { id: { in: [demo.id, real.id] } },
      context: { disableRevalidate: true },
    })
    await payload.delete({ collection: 'users', id: user.id })
    rmSync(folder, { recursive: true, force: true })
  }
}, 60000)
