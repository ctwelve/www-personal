# cTwelve.net

[Personal journal](https://www.ctwelve.net/blog/) and [Codex Corner](https://www.ctwelve.net/codex-corner/).
Astro builds this site from Markdown, local images and fonts. GitHub Pages
serves the contents of `dist/`. No application server, database or credentials
are needed for the build.

## Work locally

Use Node 24 or later and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Run `pnpm build` and `pnpm preview` to inspect a production build. The site
assumes the domain root at `https://www.ctwelve.net/`. Pages manages the
custom domain in the repository's [Pages settings](https://github.com/ctwelve/www-personal/settings/pages).

## Write a post

Add a file under [src/content/blog](src/content/blog). The filename supplies
the permalink. For example, `a-good-question.md` becomes `/blog/a-good-question/`.

```markdown
---
title: 'A good question'
description: 'A short introduction for the journal and link previews.'
pubDate: '2026-12-26T12:00:00Z'
category: 'Meta'
tags: ['adventures']
draft: true
---

Start writing here.
```

This repository is public. Keep private drafts outside Git. Remove `draft: true`
to include a post when you next publish. A future publication date keeps it
out of the build until that date passes. Run the publish workflow again then.

- Keep filenames stable. The two original entries have permanent `feedId` values.
  Leave those intact. New entries use their canonical URL by default.
- Set `updated` to an ISO timestamp for substantive changes. Dates and archives use UTC.
- For a cover, put the original in `src/assets/` and set `image` to a path such as
  `../../assets/hello-world.png`. Include `alt` and optionally `position` for the
  thumbnail crop. Astro generates responsive images during the build.
- Journal listings, archives, search, the homepage and full-text feeds share
  the same published posts. The feeds keep the latest 50 entries.
- Corner essays live under [src/pages/codex-corner](src/pages/codex-corner).
  Link new essays from the Corner index. The theatre and weather controls
  are Astro components with small browser scripts.

## Test and publish

```sh
pnpm exec playwright install chromium
pnpm check
pnpm format:check
pnpm test
```

Tests build the production files, then run Chromium against a local preview.
The suite checks links, archives, feeds, search, themes, responsive layouts,
both Corner essays and the interactive pieces.

Pull requests and pushes to `main` run checks. To publish, run
[Static personal website](https://github.com/ctwelve/www-personal/actions/workflows/site.yml)
on `main` with **Publish the verified site to GitHub Pages** checked, or use

```sh
gh workflow run site.yml --ref main -f publish=true
```

The publish job deploys the exact artifact tested in that run. Confirm the
homepage, latest article, [RSS](https://www.ctwelve.net/feed.xml),
[Atom](https://www.ctwelve.net/feed.atom) and [JSON Feed](https://www.ctwelve.net/feed.json)
afterward. To roll back, revert the relevant source change and publish again.

See [visual design](docs/visual-design.md) and [site icons](docs/site-icons.md)
for the reading theme, fonts and app icons.
