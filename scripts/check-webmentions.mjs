// Exercise a production-shaped Vercel bundle without contacting Vercel, Neon
// or senders. Run separately so normal unit tests never rewrite build output.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'

const output = '.vercel/output/'
const root = output + 'static/'
const read = (file) => readFileSync(file, 'utf8')
const json = (file) => JSON.parse(read(file))
const site = 'https://ctwelve.net'
const endpoint = site + '/api/webmention/'
const index = 'webmention-targets.json'
const env = {
  ...process.env,
  ASTRO_TELEMETRY_DISABLED: '1',
  CARDS_OFFLINE: '1',
  WEBMENTIONS_ENABLED: '1',
  VERCEL_ENV: 'production',
  DATABASE_URL: 'postgresql://fixture:private-test-value@db.example/test',
}
execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], {
  env,
  stdio: 'inherit',
})

const targets = json(root + index)
const expected = []
const files = readdirSync(root, { recursive: true })
for (const file of files.filter((name) => name.endsWith('.html'))) {
  const html = read(root + file)
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1]
  const essay = html.includes('property="og:type" content="article"')
  assert.equal(html.includes('rel="webmention" href="' + endpoint + '"'), essay, file)
  assert.equal(html.includes('action="' + endpoint + '"'), essay, file)
  if (essay) {
    assert.ok(canonical && html.includes('name="target" value="' + canonical + '"'), file)
    expected.push(canonical)
  }
}
assert.ok(expected.some((url) => url.includes('/blog/')))
assert.ok(expected.some((url) => url.includes('/codex-corner/')))
assert.deepEqual(targets, expected.sort())
const entries = json(root + 'webmention-publications.json')
assert.deepEqual(
  entries.map((item) => item.source),
  targets,
)
for (const { source, version } of entries) {
  assert.match(version, /^[a-f0-9]{64}$/)
  const page = read(root + new URL(source).pathname.slice(1) + 'index.html')
  assert.ok(page.includes('data-webmention-revision="' + version + '"'))
}
for (const file of files.filter((name) => /\.(html|xml|json|js|mjs|css)$/.test(name))) {
  assert.doesNotMatch(read(root + file), /private-test-value|webmention_inbox|DATABASE_URL/, file)
}
const route = json(output + 'config.json').routes.find(
  (r) => r.dest === '_render' && new RegExp(r.src).test('/api/webmention/'),
)
assert.ok(route)
const fn = output + 'functions/' + route.dest + '.func/'
const config = json(fn + '.vc-config.json')
process.env.DATABASE_URL = env.DATABASE_URL
process.env.VERCEL_ENV = 'production'
let dbCalls = 0
globalThis.fetch = async (url, options) => {
  if (url === site + '/' + index) return Response.json(targets)
  assert.equal(new URL(url).hostname, 'api.example')
  const sql = JSON.parse(options.body)
  assert.match(sql.query, /INSERT INTO webmention_inbox/)
  assert.equal(sql.params[0], site)
  assert.equal(sql.params[4], targets[0])
  dbCalls++
  // Simulate a duplicate so the handler need not launch a network fetch.
  return Response.json({
    command: 'SELECT',
    rowCount: 1,
    fields: [
      { name: 'id', dataTypeID: 25 },
      { name: 'limited', dataTypeID: 16 },
    ],
    rows: [[null, 'f']],
  })
}
const { default: app } = await import('../' + fn + config.handler)
const submit = (target) =>
  app.fetch(
    new Request(endpoint, {
      method: 'POST',
      body: new URLSearchParams({ source: 'https://reader.example/post/', target }),
    }),
  )
assert.equal((await submit(site + '/blog/')).status, 400)
assert.equal((await submit(targets[0])).status, 202)
const unauthenticated = await app.fetch(new Request(endpoint + 'send/', { method: 'POST' }))
assert.equal(unauthenticated.status, 401)
assert.equal(dbCalls, 1)
console.log(
  'Checked %d public targets and the %s receiver with simulated Neon HTTP.',
  targets.length,
  config.runtime,
)
