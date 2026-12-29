import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { createReceiver, processOne, targetIndex } from '@ctwelve/astro-webmention/receiver'
import { postgresInbox } from '@ctwelve/astro-webmention/postgres'
import { publicAddress } from '../packages/astro-webmention/transport.mjs'
import { verify } from '../packages/astro-webmention/verify.mjs'
import { outgoing, discover } from '../packages/astro-webmention/outbox.mjs'
import { publicRecord } from '../packages/astro-webmention/urls.mjs'

const site = 'https://journal.example'
const target = site + '/post/'
const source = 'https://reader.example/response/'
const ref = { source, target }
const post = (fields = ref) =>
  new Request(site + '/api/webmention/', {
    method: 'POST',
    body: new URLSearchParams(fields),
  })
const mentions = (title = 'A thoughtful response') => ({
  status: 200,
  html: `<title>fallback</title><meta property="og:title" content="${title}">
    <meta name="author" content="A.   Writer">
    <meta property="article:published_time" content="2026-12-20T00:00:00Z">
    <meta name="description" content="First &amp; second">
    <a href="${target}">Read the original</a>`,
})
const metadata = {
  title: 'A thoughtful response',
  author: 'A. Writer',
  date: '2026-12-20',
  excerpt: 'First & second',
}

test('only bounded URL-encoded submissions to opted-in documents reach storage', async () => {
  let saved = []
  const receive = createReceiver({
    site,
    accepts: (page) => page === target,
    inbox: () => ({
      enqueue: async (...args) => {
        saved.push(args)
        return {}
      },
    }),
  })
  for (const params of [
    {},
    { target },
    { source },
    { target, source: target },
    { source, target: site + '/search/' },
    { source, target: 'https://elsewhere.example/post/' },
    { source, target: target + '?key=2' },
    { target, source: 'http://reader.example/a' },
    { target, source: 'https://127.0.0.1/' },
    { target, source: 'https://user@reader.example/a' },
    { source, target, extra: 's'.repeat(17000) },
    [
      ['source', source],
      ['target', target],
      ['source', source],
    ],
  ])
    assert.equal((await receive(post(params))).status, 400)
  assert.equal((await receive(new Request(site))).status, 405)
  assert.equal((await receive(new Request(site, { method: 'POST', body: 'hello' }))).status, 415)
  assert.deepEqual(saved, [])
  const res = await receive(post({ source, target: target + '#part' }))
  assert.equal(res.status, 202)
  assert.deepEqual(saved, [[source, target + '#part']])
})

test('the index uses a trusted address and storage failure never acknowledges a delivery', async (t) => {
  const index = site + '/webmention-targets.json'
  const fetch = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, index)
    assert.equal(opts.redirect, 'error')
    return Response.json([target])
  })
  const receive = createReceiver({
    site,
    accepts: targetIndex(index),
    inbox() {
      throw Error('private info')
    },
  })
  assert.equal((await receive(post({ source, target: site + '/unknown/' }))).status, 400)
  const response = await receive(post())
  assert.equal(response.status, 503)
  assert.doesNotMatch(await response.text(), /private info/)
  assert.equal(fetch.mock.callCount(), 1)
})

test('verification parses real links, resolves the document base, and keeps fragments exact', async () => {
  assert.deepEqual(await verify(ref, async () => mentions()), metadata)
  const fragment = { source, target: target + '#quote' }
  assert.equal(await verify(fragment, async () => mentions()), null)
  const check = (html) => verify(fragment, async () => ({ status: 200, html }))
  const found = await check(`<base href="${site}/"><a href="post/#quote">yes</a>`)
  assert.equal(found.title, 'reader.example')
  assert.equal(
    await check(
      `<script>${fragment.target}</script><!-- <a href="${fragment.target}"> --><p>${fragment.target}</p>`,
    ),
    null,
  )
  assert.equal(await verify(ref, async () => ({ status: 410 })), null)
  await assert.rejects(verify(ref, async () => ({ status: 503 })))
})

test('verification bounds redirects and restricts every destination to public addresses', async () => {
  for (const ip of [
    '127.0.0.1',
    '10.1.2.3',
    '169.254.1.1',
    '::1',
    '::ffff:192.168.1.1',
    'fe80::1',
    'fc00::1',
  ])
    assert.equal(publicAddress(ip), false)
  assert.equal(publicAddress('1.1.1.1'), true)
  assert.equal(publicAddress('2606:4700:4700::1111'), true)
  let count = 0
  await assert.rejects(
    verify(ref, async () => {
      count++
      return { status: 302, location: 'https://127.0.0.1/' }
    }),
  )
  assert.equal(count, 1)
  count = 0
  await assert.rejects(
    verify(ref, async () => {
      count++
      return { status: 301, location: '/next' }
    }),
  )
  assert.equal(count, 4)
})

test('approval exports only the explicit public fields', () => {
  assert.deepEqual(publicRecord({ ...ref, ...metadata, id: 'secret', job: 'internal' }, site), {
    ...ref,
    ...metadata,
  })
  assert.throws(() => publicRecord({ ...ref, ...metadata, source: 'javascript:void(0)' }, site))
})

test('private Postgres inbox', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const query = async (sql, args) => (await db.query(sql, args)).rows
  const inbox = postgresInbox(site, query)
  await inbox.init()
  await inbox.init()
  const tasks = []
  const receive = createReceiver({
    site,
    accepts: (page) => page === target,
    inbox: () => inbox,
    waitUntil: (task) => tasks.push(task),
    verify: (job) => verify(job, async () => mentions()),
  })

  await t.test(
    'durable queue, isolated sites, repeated notifications, moderation and changes',
    async () => {
      assert.equal((await receive(post())).status, 202)
      await Promise.all(tasks)
      assert.equal((await receive(post())).status, 202)
      assert.equal(tasks.length, 1)
      const rows = await inbox.inbox()
      assert.equal(rows.length, 1)
      const { id, revision } = rows[0]
      assert.equal(rows[0].state, 'pending')
      assert.deepEqual((await inbox.inspect(id)).metadata, metadata)
      assert.deepEqual(await inbox.published(), [])
      const other = postgresInbox('https://elsewhere.example', query)
      assert.equal(await other.inspect(id), undefined)
      await inbox.moderate(id, revision, 'approved')
      const publicVersion = [{ ...ref, ...metadata }]
      assert.deepEqual(await inbox.published(), publicVersion)
      await query("UPDATE webmention_inbox SET submitted_at = now() - interval '2 minutes'", [])
      assert.equal((await receive(post())).status, 202)
      await Promise.all(tasks)
      assert.equal(tasks.length, 2)
      assert.deepEqual(await inbox.published(), publicVersion)
      await inbox.recheck(id)
      await processOne(inbox, id, async () => {
        throw Error('timeout')
      })
      assert.deepEqual(await inbox.published(), publicVersion)
      assert.ok((await inbox.inspect(id)).due)
      await query('UPDATE webmention_inbox SET due = now() WHERE id = $1', [id])
      await processOne(inbox, id, async () => ({ ...metadata, title: 'A new version' }))
      assert.deepEqual(await inbox.published(), [])
      await assert.rejects(inbox.moderate(id, revision, 'approved'))
      const changed = await inbox.inspect(id)
      assert.equal(changed.state, 'pending')
      await inbox.moderate(id, changed.revision, 'approved')
      assert.equal((await inbox.published())[0].title, 'A new version')
      await inbox.recheck(id)
      await processOne(inbox, id, async () => null)
      assert.deepEqual(await inbox.published(), [])
      assert.equal((await inbox.inspect(id)).state, 'withdrawn')
    },
  )

  await t.test('a stale worker cannot undo revocation or a host block', async () => {
    const url = source + 'two'
    const { id } = await inbox.enqueue(url, target)
    const job = await inbox.claim(id)
    assert.equal(await inbox.claim(id), undefined)
    await inbox.moderate(id, 0, 'rejected')
    await inbox.finish(job, metadata)
    assert.equal((await inbox.inspect(id)).state, 'rejected')
    const next = await inbox.enqueue(source + 'three', target)
    const held = await inbox.claim(next.id)
    await inbox.block('reader.example')
    await inbox.finish(held, metadata)
    assert.equal((await inbox.inspect(next.id)).state, 'rejected')
    assert.equal((await inbox.enqueue(source + 'four', target)).id, null)
    assert.deepEqual(await inbox.published(), [])
  })

  await t.test(
    'outbox previews silently, remembers deliveries and resends edits and removals',
    async () => {
      const calls = []
      const destination = 'https://publisher.example/article'
      const endpoint = 'https://publisher.example/receive?channel=1'
      const link = '<../receive?channel=1>; rel="alternate webmention"'
      const html = '<link rel="webmention" href="/fallback">'
      assert.equal(discover({ html, link }, destination).href, endpoint)
      assert.equal(discover({ html }, destination).pathname, '/fallback')
      assert.equal(
        discover({ html: '<a rel="webmention" href="inbox">send</a>' }, destination).pathname,
        '/inbox',
      )
      let content = `<a href="${destination}">one</a><a href="${destination}">two</a>
      <a href="https://guest.example/" rel="ugc">ignored</a>`
      const read = async (url) => {
        if (url.href === target)
          return {
            status: 200,
            html: `<link rel="canonical" href="${target}">
          <div class="e-content">${content}</div><a href="https://other.example/">ignored</a>`,
          }
        calls.push(url.href)
        return { status: 200, html, link }
      }
      const post = async (url, from, to) => {
        calls.push(url.href)
        assert.equal(from, target)
        assert.equal(to, destination)
        return 202
      }
      const options = { site, source: target, inbox, read, post }
      assert.deepEqual(await outgoing(options), [{ target: destination, change: 'added' }])
      assert.equal(calls.length, 0)
      const send = () => outgoing({ ...options, send: true })
      assert.equal((await send())[0].status, 'accepted')
      assert.deepEqual(await send(), [])
      assert.deepEqual(calls, [destination, endpoint])
      content += 'A revision.'
      assert.equal((await send())[0].change, 'updated')
      content = 'Link removed.'
      assert.equal((await send())[0].change, 'removed')
      assert.deepEqual(await send(), [])
      assert.deepEqual(await inbox.deliveries(target), [])
      await assert.rejects(outgoing({ ...options, source }))
    },
  )

  await t.test('per-host limit caps queued work', async () => {
    for (let i = 0; i < 10; i++) {
      assert.ok((await inbox.enqueue('https://busy.example/' + i, target)).id)
    }
    assert.equal((await receive(post({ source: 'https://busy.example/11', target }))).status, 429)
  })
})
