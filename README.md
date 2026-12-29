# cTwelve.net

An Astro site for the [journal](https://ctwelve.net/blog/) and
[Codex Corner](https://ctwelve.net/codex-corner/).

## Local development

Use Node.js 26 and npm to match the Node.js version set in the Vercel project.

```sh
npm ci
npm run dev
```

Run `npm run build` to write the static site to `dist/`. Run `npm run preview`
to inspect that build locally.

## Writing

Add a Markdown file in [src/content/blog](src/content/blog). Its filename
sets the permalink, so `a-good-question.md` becomes `/blog/a-good-question/`.

```markdown
---
title: "A good question"
description: "A short introduction for the journal and link previews."
pubDate: "2026-12-26T12:00:00Z"
category: "Meta"
tags: ["adventures"]
---

Start writing here.
```

- Keep private drafts outside this public repository. A post with `draft: true`
  or a future publication date stays out of the build. Rebuild after the date passes.
- Use UTC timestamps for `pubDate` and optional `updated`. Keep existing `feedId`
  values stable so feed readers recognize older entries.
- Put cover images in [src/assets](src/assets). Set `image` to a relative path
  such as `../../assets/hello-world.png` and supply `alt` text.
- The homepage, journal, archives, search, and feeds use the same collection.
  See [the schema](src/content.config.ts) for all fields.
- Add Corner essays in [src/pages/codex-corner](src/pages/codex-corner)
  and link them from its index. The theatre and weather controls live in
  [src/components](src/components).

## Link and video cards

Put a URL or a Markdown link in a paragraph of its own in a journal entry.
For example, both of these get previews.

```markdown
https://www.youtube.com/watch?v=b86dzTFJbkc&t=90

[The moral roots of liberals and conservatives](https://www.ted.com/talks/jonathan_haidt_on_the_moral_mind)
```

Astro looks for Open Graph and Twitter card metadata at build time. A supplied
link label wins over the publisher's title. YouTube, Vimeo and TED talks get
click-to-load players with direct links. Images are processed locally, and
third-party player HTML is never copied into the page.

Links within a sentence, quotations and the syndication feeds keep their
original formatting. If a publisher has no usable metadata or times out,
the ordinary link still works. Keep a URL in a sentence to skip the lookup.

The Medium imports have saved previews in [link-cards.json](src/data/link-cards.json)
and [public/link-cards](public/link-cards). New links need no configuration.
Use `CARDS_OFFLINE=1 npm run build` to skip network lookups and `npm test`
to run the card tests.

## Webmentions

The journal and Codex Corner use the local
[Astro Webmention integration](packages/astro-webmention/README.md).
The private inbox is optional. The public site builds offline from
[src/data/webmentions.json](src/data/webmentions.json), which contains only
responses selected for publication. The form and discovery link stay hidden
until the receiver is enabled.

1. Connect a dedicated [Neon database](https://vercel.com/marketplace/neon)
   to production. Give the function a private `DATABASE_URL` and make it
   available locally through the shell or an ignored `.env.local`.
   Keep production data and credentials out of preview environments.
2. Run `npm run mentions -- init` once. Set `WEBMENTIONS_ENABLED=1` in
   production and deploy. The Node route at `/api/webmention/` uses the
   generated `/webmention-targets.json` to accept only opted-in essays.
3. Use `npm run mentions -- verify` to recover delayed work, then
   `npm run mentions -- inbox` and `npm run mentions -- inspect 42` to review.
   Run `npm run mentions -- approve 42.1` with the reference from inspection.
4. Run `npm run mentions -- export`, review the public JSON diff, and publish
   it with the site. Never commit private inbox data or credentials.

After Vercel promotes a Git deployment, the
[Outbound Webmentions workflow](.github/workflows/webmentions.yml) checks
the live journal and Corner. Only new or changed Markdown sources notify
linked sites. Unchanged posts, previews, and failed builds send nothing.
Changes to approved responses, link previews or site styling do not count as
edits. The original nine essays were recorded as the starting point.

Keep repository dispatch events enabled in Vercel's Git settings. The workflow
uses GitHub's short-lived identity token and the production commit ID to call
`/api/webmention/send/`. It needs no GitHub database secret. If a delivery
fails, re-run Outbound Webmentions on the live `main` commit. Successful
deliveries are remembered individually. A failed notification cannot block
site publication.

`vercel env run -e production -- npm run mentions -- inbox` reads the private
inbox without saving production credentials. `npm run mentions -- help` lists
moderation and manual delivery commands.
No notifications are sent during a build. `npm run test:webmention-build`
builds the enabled Vercel bundle locally with test credentials, checks the
target list, and exercises the route with simulated Neon HTTP responses.
Run the normal static build afterward to restore `dist/`.

## Publishing

Vercel automatically builds and publishes pushes to `main` in the
[`www-personal` project](https://vercel.com/c-twelve-net/www-personal).
Run `npm test` and `npm run build` locally to check changes before pushing.

The canonical URL for pages, feeds, and sitemaps is `https://ctwelve.net`.
Keep the trailing slash setting in `vercel.json` aligned with `astro.config.mjs`.
The `www` redirect is configured on Vercel. Porkbun hosts the DNS records.
