# cTwelve.net

An Astro site for the [journal](https://www.ctwelve.net/blog/) and
[Codex Corner](https://www.ctwelve.net/codex-corner/).

## Local development

Use Node.js 24 and npm.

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

## Publishing

[GitHub Pages](.github/workflows/astro.yml) builds and deploys each push to
`main`. The workflow supplies the site URL from Pages settings. Run it again
after changing the domain or enabling HTTPS to refresh absolute links in the
pages, feeds, and sitemaps. Local builds use the URL in `astro.config.mjs`.
