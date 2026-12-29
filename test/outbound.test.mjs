import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import test from 'node:test'
import { PGlite } from '@electric-sql/pglite'
import { postgresInbox } from '@ctwelve/astro-webmention/postgres'
import { publishUpdates } from '@ctwelve/astro-webmention/publisher'
import { discover } from '../packages/astro-webmention/outbox.mjs'
import { readResponse } from '../packages/astro-webmention/transport.mjs'
import { publisher, trustedWorkflow } from '../src/lib/publish-hook.mjs'

const site = 'https://journal.example'
const source = site + '/essay/'
const first = '1'.repeat(64)
const second = '2'.repeat(64)
const third = '3'.repeat(64)
const a = 'https://a.example/post'
const b = 'https://b.example/post'
const c = 'https://c.example/post'

const limit = 1024 * 1024
const tag = Buffer.from('<link rel="webmention" href="/inbox">')
function response(chunks, headers = {}, complete = false) {
  return Object.assign(Readable.from(chunks), {
    statusCode: 200,
    headers: { 'content-type': 'text/html', ...headers },
    complete,
  })
}

test('a Webmention Link header ends discovery before reading the body', async () => {
  const stream = response([tag], {
    link: '</style>; rel=preload, </header>; rel="alternate webmention"',
    'content-encoding': 'gzip',
  })
  const page = await readResponse(stream, { discovery: true })
  assert.equal(discover(page, a).href, 'https://a.example/header')
  assert.equal(stream.readableDidRead, false)
  assert.ok(stream.destroyed)
})

test('discovery sees an endpoint ending at the byte limit and skips anything later', async () => {
  const padding = Buffer.alloc(limit - tag.length, ' ')
  const stream = response([padding, Buffer.concat([tag, tag])], { link: '</>; rel=canonical' })
  const page = await readResponse(stream, { discovery: true })
  assert.equal(Buffer.byteLength(page.html), limit)
  assert.equal(discover(page, a).href, 'https://a.example/inbox')
  assert.ok(stream.destroyed)

  const late = response([Buffer.alloc(limit, ' '), tag])
  const prefix = await readResponse(late, { discovery: true })
  assert.equal(Buffer.byteLength(prefix.html), limit)
  assert.equal(discover(prefix, a), undefined)
  assert.ok(late.destroyed)
})

test('short interrupted responses still fail and source pages must always be complete', async () => {
  await assert.rejects(readResponse(response([tag]), { discovery: true }), /Incomplete/)
  await assert.rejects(readResponse(response([Buffer.alloc(limit)])), /Incomplete/)
  await assert.rejects(
    readResponse(response([Buffer.alloc(limit), tag], { link: '</header>; rel=webmention' }, true)),
    /Document too large/,
  )
  assert.equal((await readResponse(response([tag], {}, true))).html, tag.toString())
})

test('only new or changed production essays notify publishers', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const inbox = postgresInbox(site, async (text, args) => (await db.query(text, args)).rows)
  await inbox.init()
  const archive = { source: site + '/old/', version: first }
  await inbox.baseline([archive])
  // An accidental second seed must never overwrite a stored revision.
  await inbox.baseline([{ ...archive, version: second }])
  assert.deepEqual(await inbox.publications(), [archive])
  assert.deepEqual(await inbox.deliveries(archive.source), [])
  let current = first
  let links = [a, b, c]
  let failB = false
  const posted = [],
    reads = []
  const read = async (url) => {
    reads.push(url.href)
    if (url.href === source)
      return {
        status: 200,
        html: `<link rel="canonical" href="${source}"><a href="https://outside.example/">nav</a>
        <article class="e-content" data-webmention-revision="${current}">
          ${links.map((link) => `<a href="${link}">cited</a>`).join('')}
          <a href="https://optout.example/" rel="NOFOLLOW">no</a>
        </article>
        <a href="https://reader.example/">approved response</a>`,
      }
    return {
      status: 200,
      html: url.href === c ? '<p>No endpoint</p>' : '<link rel="webmention" href="/inbox">',
    }
  }
  const post = async (endpoint, from, to) => {
    assert.equal(from, source)
    assert.equal(endpoint.href, new URL('/inbox', to).href)
    posted.push(to)
    return failB && to === b ? 503 : 202
  }
  const run = (version) =>
    publishUpdates({ site, inbox, entries: [archive, { source, version }], read, post })
  assert.deepEqual(await run(first), {
    checked: 2,
    changed: 1,
    accepted: 2,
    unsupported: 1,
    failed: 0,
  })
  assert.deepEqual(posted, [a, b])
  reads.length = 0
  assert.equal((await run(first)).changed, 0)
  assert.deepEqual(reads, [])
  // A stale CDN copy must never cause a delivery or advance the revision.
  assert.equal((await run(second)).failed, 1)
  assert.deepEqual(posted, [a, b])
  current = second
  failB = true
  assert.equal((await run(second)).failed, 1)
  failB = false
  assert.equal((await run(second)).accepted, 1)
  assert.deepEqual(posted, [a, b, a, b, b])
  current = third
  links = [b]
  await Promise.all([run(third), run(third)])
  assert.deepEqual(posted, [a, b, a, b, b, b, a])
  assert.deepEqual(await inbox.deliveries(source), [{ target: b, version: third }])
  await assert.rejects(
    publishUpdates({ site, inbox, entries: [{ source: a, version: first }], read, post }),
  )
})

test('only the main-branch publisher workflow can request delivery', () => {
  const claims = {
    repository_id: '1363619330',
    repository: 'ctwelve/www-personal',
    ref: 'refs/heads/main',
    workflow_ref: 'ctwelve/www-personal/.github/workflows/webmentions.yml@refs/heads/main',
    event_name: 'repository_dispatch',
  }
  assert.ok(trustedWorkflow(claims))
  assert.ok(trustedWorkflow({ ...claims, event_name: 'workflow_dispatch' }))
  for (const key of Object.keys(claims))
    assert.equal(trustedWorkflow({ ...claims, [key]: 'other' }), false)
})

test('the trigger rejects previews, unauthenticated callers and superseded deployments', async (t) => {
  const settings = { site, publicationsURL: site + '/webmention-publications.json' }
  const trigger = publisher({
    settings,
    inbox: () => {
      throw Error('unreachable')
    },
    auth: async (token) => token === 'fixture',
  })
  const req = (token) =>
    new Request(site + '/api/webmention/send/', {
      method: 'POST',
      headers: token ? { authorization: 'Bearer ' + token, 'x-publication-commit': 'abc' } : {},
    })
  const saved = { env: process.env.VERCEL_ENV, sha: process.env.VERCEL_GIT_COMMIT_SHA }
  t.after(() => {
    for (const [key, value] of Object.entries({
      VERCEL_ENV: saved.env,
      VERCEL_GIT_COMMIT_SHA: saved.sha,
    })) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  })
  process.env.VERCEL_ENV = 'preview'
  assert.equal((await trigger(req('fixture'))).status, 404)
  process.env.VERCEL_ENV = 'production'
  process.env.VERCEL_GIT_COMMIT_SHA = 'def'
  assert.equal((await trigger(req())).status, 401)
  assert.equal((await trigger(req('other'))).status, 401)
  assert.equal((await trigger(req('fixture'))).status, 409)
  process.env.VERCEL_GIT_COMMIT_SHA = 'abc'
  const entries = [{ source, version: first }]
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, settings.publicationsURL)
    return Response.json(entries)
  })
  const ok = publisher({
    settings,
    inbox: () => ({}),
    auth: async () => true,
    publish: async (args) => {
      assert.deepEqual(args.entries, entries)
      return { checked: 1 }
    },
  })
  assert.deepEqual(await (await ok(req('fixture'))).json(), { checked: 1 })
})
