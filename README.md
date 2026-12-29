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

## Publishing

Vercel automatically builds and publishes pushes to `main` in the
[`www-personal` project](https://vercel.com/c-twelve-net/www-personal).
Run `npm test` and `npm run build` locally to check changes before pushing.

The canonical URL for pages, feeds, and sitemaps is `https://ctwelve.net`.
Keep the trailing slash setting in `vercel.json` aligned with `astro.config.mjs`.
The `www` redirect is configured on Vercel. Porkbun hosts the DNS records.
