# @ctwelve/astro-webmention

An Astro 7 integration for editorially selected [Webmentions](https://www.w3.org/TR/webmention/).
A server can accept notifications while every essay, including its responses,
remains static HTML. The build reads a public JSON file. An optional Node route
and a private Postgres database handle delivery. The package is developed
locally and has not been published to npm.

## Render responses on a static site

Install the package from its directory or a local `npm pack` tarball. Set the
canonical site URL and create `webmentions.json` at the project root containing
`[]`.

```js
import { defineConfig } from 'astro/config'
import webmentions from '@ctwelve/astro-webmention'

export default defineConfig({
  site: 'https://journal.example',
  integrations: [webmentions({ snapshot: './webmentions.json' })],
})
```

Use the components on individual articles. Each must have an absolute,
same-origin canonical URL matching the generated page. Mark only the author's
writing with `e-content` if you want outbound notifications.

```astro
---
import Discovery from '@ctwelve/astro-webmention/Discovery.astro'
import Webmentions from '@ctwelve/astro-webmention/Webmentions.astro'
---
<html lang="en">
  <head>
    <link rel="canonical" href={new URL(Astro.url.pathname, Astro.site)} />
    <Discovery />
  </head>
  <body>
    <article class="e-content"><slot /></article>
    <Webmentions heading="Elsewhere" />
  </body>
</html>
```

Style `.webmentions`, `.mention-byline` and `.mention-excerpt` in your own
stylesheet. The component renders escaped text and links without client
JavaScript. Set `form={false}` to omit the manual form. Without a configured
receiver, both the form and discovery are absent and saved responses still render.

## Enable a private receiver

Use a Node adapter that supports on-demand routes. For Vercel, install
`@astrojs/vercel` and `@vercel/functions`. Add `adapter: vercel()` to the
configuration above and pass `receiver: './src/webmention.mjs'` to the
integration. The default route is `/api/webmention`. Customize `path` using
slash-separated segments without a trailing slash. Astro's `base` and
`trailingSlash` settings determine the advertised URL.

```js
// src/webmention.mjs
import { settings } from 'virtual:astro-webmention'
import { createReceiver, targetIndex } from '@ctwelve/astro-webmention/receiver'
import { neonInbox } from '@ctwelve/astro-webmention/postgres'
import { waitUntil } from '@vercel/functions'

const receive = createReceiver({
  site: settings.site,
  accepts: targetIndex(settings.manifestURL),
  inbox: () => neonInbox(settings.site),
  waitUntil,
})

export const POST = ({ request }) => receive(request)
```

The integration writes `webmention-targets.json` from the rendered discovery
and canonical links. The handler reads that fixed file from the configured site,
caching it for a minute. Deploy the static output and receiver together. For
local development or another host, supply your own `accepts(pageURL)` predicate.
Keep previews isolated from the production inbox.

The reference adapter uses [Neon's HTTP driver](https://neon.com/docs/serverless/serverless-driver)
with a private `DATABASE_URL`. For another Postgres driver use
`postgresInbox(siteOrigin, async (sql, args) => (await pool.query(sql, args)).rows)`.
The supplied CLI uses Neon. Use a dedicated database and keep its credentials
out of public variables, browser code and Git.

## Operate the inbox

Run `astro-webmention --site https://journal.example help` for the full CLI.
Supply `--snapshot path/to/file.json` if you changed the filename. `init`
creates tables and indexes. It is safe to repeat. One database may hold
multiple origins. Each command operates on one origin.

1. A sender posts URL-encoded `source` and `target`. The receiver queues eligible
   requests in Postgres before returning `202`. Repeats are coalesced, including
   a one-minute cooldown. A blocked or rejected submission gets the same generic
   acknowledgment. Soft limits are ten submissions per host and sixty per site
   per minute. Configure request limits at the host as well for a public endpoint.
2. `waitUntil` starts verification after enqueueing. Without it, run `verify`
   from a trusted worker. Run `verify` periodically in either case to recover
   interrupted tasks and retry temporary failures. Each run processes up to 20
   due jobs. Four failed attempts leave the item available for `recheck ID`.
   The integration does not install a scheduler.
3. Use `inbox` and `inspect ID`. Review the actual URL, including query parameters,
   byline, title, date and description. Check that those details are suitable
   to republish. Approval applies to the exact revision shown by `inspect`.
   `approve 42.1`, `reject 42.1` and `block example.org` change the private data.
   Blocking applies to that exact submitted hostname and revokes previous approvals.
4. Run `export` and review the diff. Only target, source, title and optional
   author, date and excerpt are exported. Publish with a normal site build.
   Removing or rejecting an entry takes effect after the next export and deploy.
   Public Git history retains previously published data.

Verification supports external HTTPS HTML documents on the standard port.
It checks real anchor and area links, including exact fragments, with at most
three redirects, a six-second deadline and a 1 MiB limit. The downloader
restricts DNS results to public addresses. A successful recheck with a missing
link or a `410` withdraws the entry. Changed display fields return to review.
Temporary failures preserve the last approval. Recheck a specific entry with
`recheck ID` followed by `verify`. Source HTML is never stored.

## Notify other sites

After deployment, use `outbox URL` with the canonical URL of a live essay to
review changes. It reads the published essay and delivery history. The manual command
`send URL` contacts the linked sites. It checks the HTTP `Link` header first,
then looks for a Webmention link or anchor in the first 1 MiB of HTML.
If neither advertises an endpoint, the sender skips the target without
counting it as a failure. It records successful notifications. Edits and
removed links are considered on the next run. A deleted article must return
`410` to signal deletion. Missing endpoints and failed deliveries are not
marked successful. Running an Astro build never sends Webmentions.


### Automatic delivery after publication

Supply `sender: './src/send-webmentions.mjs'` alongside `receiver` to inject a
second Node route at the receiver path plus `/send`. The build also writes
`webmention-publications.json` with each opted-in article's canonical `source`
and `version`. Use one `e-content` element per page. To ignore generated HTML
changes, set `data-webmention-revision` on that element to the hex SHA-256
digest of the original Markdown. The default digest covers the rendered body.

Run `init` to add the publication table. Before enabling automatic processing
on an existing site, call `await inbox.baseline(entries)` once with the already
published entries to skip historical notifications. This only inserts missing
revisions and never records fictitious deliveries.

The sender route should accept authenticated production deployment events
only. Fetch `settings.publicationsURL` from the canonical site after promotion.
Pass the parsed array to `publishUpdates({ site: settings.site, inbox, entries })`
from `@ctwelve/astro-webmention/publisher`. Never accept entries or URLs from
the caller. Inspect the returned `failed` count for retryable failures. The
sender checks live page revisions, coalesces overlapping work in Postgres, and
reuses delivery receipts across retries. A removed link can notify a previous
recipient. For a deleted article use the manual `send URL` with a live `410`.
