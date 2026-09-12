# cTwelve.net

A personal website built with Next.js and Payload CMS, derived from the Payload website template.

You can deploy to Vercel, using Neon and Vercel Blob Storage with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?build-command=pnpm%20run%20ci&demo-description=A%20production-ready%20website%20built%20with%20Payload%2C%20the%20only%20Next.js-native%20CMS.&demo-image=%2F%2Fimages.ctfassets.net%2Fe5382hct74si%2F1EyBgbstPv4d6NMwzldDyY%2F58d07399ce2a2bb51341125fe4f51572%2Fpayloadwebsitetempate_vercel_thumbnail.jpg&demo-title=Payload%20Website%20Starter&demo-url=https%3A%2F%2Fpayload-vercel-website-demo.vercel.app%2F&env=PAYLOAD_SECRET%2CCRON_SECRET%2CPREVIEW_SECRET&from=templates&project-name=Payload%20Website%20Starter&repository-name=payload-website-starter&repository-url=https%3A%2F%2Fgithub.com%2Fpayloadcms%2Fpayload%2Ftree%2F3.x%2Ftemplates%2Fwith-vercel-website&skippable-integrations=1&stores=%255B%257B%2522type%2522%253A%2522integration%2522%252C%2522productSlug%2522%253A%2522neon%2522%252C%2522integrationSlug%2522%253A%2522neon%2522%257D%252C%257B%2522type%2522%253A%2522blob%2522%257D%255D)

This template is right for you if you are working on:

- A personal or enterprise-grade website, blog, or portfolio
- A content publishing platform with a fully featured publication workflow
- Exploring the capabilities of Payload

Core features:

- [Pre-configured Payload Config](#how-it-works)
- [Authentication](#users-authentication)
- [Access Control](#access-control)
- [Layout Builder](#layout-builder)
- [Draft Preview](#draft-preview)
- [Live Preview](#live-preview)
- [On-demand Revalidation](#on-demand-revalidation)
- [SEO](#seo)
- [Search](#search)
- [Redirects](#redirects)
- [Jobs and Scheduled Publishing](#jobs-and-scheduled-publish)
- [Website](#website)

## Quick start – Deploying to Vercel

Click the 'Deploy' button to spin up this template directly into Vercel hosting. It will first prompt you save this template into your own Github repo so that you own the code and can make any changes you want to it. You will be prompted to set up the required services and secrets. Once the app is built and deployed, you can visit your site using the generated URL.

Set up the following services and secrets and then once the app has been built and deployed you will be able to visit your site at the generated URL.

Open `/admin` to create an administrator and begin authoring. A blank homepage is provided until you publish a page with slug `home`.

### Services

This project uses the following services integrated into Vercel which you will need to click "Add" and "Connect" for:

Neon Database - Postgres-based cloud database used to host your data

Vercel Blob Storage - object storage used to host your files such as images and videos

The connection variables will automatically be setup for you on Vercel when these services are connected.

#### Secrets

You will be prompted to add the following secret values to your project. These should be long unguessable strong passwords, you can also use a password manager to generate one for these.

CRON_SECRET - used for running cron on Vercel

PAYLOAD_SECRET - used by Payload to sign secrets like JWT tokens

PREVIEW_SECRET - used by Payload for secured live previews of your content

## Quick Start - local setup

To spin up this template locally, follow these steps:

### Clone

After you click the `Deploy` button above, you'll want to have standalone copy of this repo on your machine. If you've already cloned this repo, skip to [Development](#development).

### Development

1. First [clone the repo](#clone) if you have not done so already
2. `cd my-project && cp .env.example .env` to copy the example environment variables. You'll need to add the `POSTGRES_URL` and `BLOB_READ_WRITE_TOKEN` from your Vercel project to your `.env` if you want to use Vercel Blob and the Neon database that was created for you.

   > _NOTE: If the connection string value includes `localhost` or `127.0.0.1`, the code will automatically use a normal postgres adapter instead of Vercel._. You can override this functionality by setting `forceUseVercelPostgres: true` if desired.

3. `pnpm install && pnpm dev` to install dependencies and start the dev server
4. open `http://localhost:3000` to open the app in your browser

That's it! Changes made in `./src` will be reflected in your app. Follow the on-screen instructions to login and create your first admin user. Then check out [Production](#production) once you're ready to build and serve your app, and [Deployment](#deployment) when you're ready to go live.

#### Docker (Optional)

If you prefer to use Docker for local development instead of a local Postgres instance, the provided docker-compose.yml file can be used.

To do so, follow these steps:

- Modify the `POSTGRES_URL` in your `.env` file to `postgres://postgres@localhost:54320/<dbname>`
- Modify the `docker-compose.yml` file's `POSTGRES_DB` to match the above `<dbname>`
- Run `docker-compose up` to start the database, optionally pass `-d` to run in the background.

## How it works

The Payload config is tailored specifically to the needs of most websites. It is pre-configured in the following ways:

### Collections

See the [Collections](https://payloadcms.com/docs/configuration/collections) docs for details on how to extend this functionality.

- #### Users (Authentication)

  Users are auth-enabled collections that have access to the admin panel and unpublished content. See [Access Control](#access-control) for more details.

  For additional help, see the official [Auth Example](https://github.com/payloadcms/payload/tree/3.x/examples/auth) or the [Authentication](https://payloadcms.com/docs/authentication/overview#authentication-overview) docs.

- #### Blog

  Posts are used to generate blog posts, news articles, or any other type of content that is published over time. All posts are layout builder enabled so you can generate unique layouts for each post using layout-building blocks, see [Layout Builder](#layout-builder) for more details. Posts are also draft-enabled so you can preview them before publishing them to your website, see [Draft Preview](#draft-preview) for more details.

- #### Pages

  All pages are layout builder enabled so you can generate unique layouts for each page using layout-building blocks, see [Layout Builder](#layout-builder) for more details. Pages are also draft-enabled so you can preview them before publishing them to your website, see [Draft Preview](#draft-preview) for more details.

- #### Media

  This is the uploads enabled collection used by pages, posts, and projects to contain media like images, videos, downloads, and other assets. It features pre-configured sizes, focal point and manual resizing to help you manage your pictures.

- #### Categories

  A taxonomy used to group posts together. Categories can be nested inside of one another, for example "News > Technology". See the official [Payload Nested Docs Plugin](https://payloadcms.com/docs/plugins/nested-docs) for more details.

### Globals

See the [Globals](https://payloadcms.com/docs/configuration/globals) docs for details on how to extend this functionality.

- `Header`

  The data required by the header on your front-end like nav links.

- `Footer`

  Same as above but for the footer of your site.

## Access control

Basic access control is setup to limit access to various content based based on publishing status.

- `users`: Users can access the admin panel and create or edit content.
- `blog`: Everyone can access published posts, but only users can create, update, or delete them.
- `pages`: Everyone can access published pages, but only users can create, update, or delete them.

For more details on how to extend this functionality, see the [Payload Access Control](https://payloadcms.com/docs/access-control/overview#access-control) docs.

## Layout Builder

Create unique page layouts for any type of content using a powerful layout builder. This template comes pre-configured with the following layout building blocks:

- Hero
- Content
- Media
- Call To Action
- Archive

Each block is fully designed and built into the front-end website that comes with this template. See [Website](#website) for more details.

## Lexical editor

A deep editorial experience that allows complete freedom to focus just on writing content without breaking out of the flow with support for Payload blocks, media, links and other features provided out of the box. See [Lexical](https://payloadcms.com/docs/lexical/overview) docs.

## Draft Preview

All posts and pages are draft-enabled so you can preview them before publishing them to your website. To do this, these collections use [Versions](https://payloadcms.com/docs/configuration/collections#versions) with `drafts` set to `true`. This means that when you create a new post, project, or page, it will be saved as a draft and will not be visible on your website until you publish it. This also means that you can preview your draft before publishing it to your website. To do this, we automatically format a custom URL which redirects to your front-end to securely fetch the draft version of your content.

Since the front-end of this template is statically generated, this also means that pages, posts, and projects will need to be regenerated as changes are made to published documents. To do this, we use an `afterChange` hook to regenerate the front-end when a document has changed and its `_status` is `published`.

For more details on how to extend this functionality, see the official [Draft Preview Example](https://github.com/payloadcms/payload/tree/3.x/examples/draft-preview).

## Live preview

In addition to draft previews you can also enable live preview to view your end resulting page as you're editing content with full support for SSR rendering. See [Live preview docs](https://payloadcms.com/docs/live-preview/overview) for more details.

## On-demand Revalidation

We've added hooks to collections and globals so that all of your pages, posts, footer, or header changes will automatically be updated in the frontend via on-demand revalidation supported by Nextjs.

> Note: if an image has been changed, for example it's been cropped, you will need to republish the page it's used on in order to be able to revalidate the Nextjs image cache.

## SEO

This template comes pre-configured with the official [Payload SEO Plugin](https://payloadcms.com/docs/plugins/seo) for complete SEO control from the admin panel. All SEO data is fully integrated into the front-end website that comes with this template. See [Website](#website) for more details.

## Search

This template also pre-configured with the official [Payload Search Plugin](https://payloadcms.com/docs/plugins/search) to showcase how SSR search features can easily be implemented into Next.js with Payload. See [Website](#website) for more details.

## Redirects

If you are migrating an existing site or moving content to a new URL, you can use the `redirects` collection to create a proper redirect from old URLs to new ones. This will ensure that proper request status codes are returned to search engines and that your users are not left with a broken link. This template comes pre-configured with the official [Payload Redirects Plugin](https://payloadcms.com/docs/plugins/redirects) for complete redirect control from the admin panel. All redirects are fully integrated into the front-end website that comes with this template. See [Website](#website) for more details.

## Jobs and Scheduled Publish

We have configured [Scheduled Publish](https://payloadcms.com/docs/versions/drafts#scheduled-publish) which uses the [jobs queue](https://payloadcms.com/docs/jobs-queue/jobs) in order to publish or unpublish your content on a scheduled time. The tasks are run on a cron schedule and can also be run as a separate instance if needed.

> Note: When deployed on Vercel, depending on the plan tier, you may be limited to daily cron only.

## Website

This template includes a beautifully designed, production-ready front-end built with the [Next.js App Router](https://nextjs.org), served right alongside your Payload app in a instance. This makes it so that you can deploy both your backend and website where you need it.

Core features:

- [Next.js App Router](https://nextjs.org)
- [TypeScript](https://www.typescriptlang.org)
- [React Hook Form](https://react-hook-form.com)
- [Payload Admin Bar](https://github.com/payloadcms/payload/tree/3.x/packages/admin-bar)
- [TailwindCSS styling](https://tailwindcss.com/)
- [shadcn/ui components](https://ui.shadcn.com/)
- User Accounts and Authentication
- Fully featured blog
- Publication workflow
- Dark mode
- Pre-made layout building blocks
- SEO
- Search
- Redirects
- Live preview

## Development

To spin up this example locally, follow the [Quick Start](#quick-start). Create your own pages, blog entries, and media in `/admin`.

### Working with Postgres

Postgres and other SQL-based databases follow a strict schema for managing your data. In comparison to our MongoDB adapter, this means that there's a few extra steps to working with Postgres.

Note that often times when making big schema changes you can run the risk of losing data if you're not manually migrating it.

#### Local development

Ideally we recommend running a local copy of your database so that schema updates are as fast as possible. By default the Postgres adapter has `push: true` for development environments. This will let you add, modify and remove fields and collections without needing to run any data migrations.

If your database is pointed to production you will want to set `push: false` otherwise you will risk losing data or having your migrations out of sync.

#### Migrations

[Migrations](https://payloadcms.com/docs/database/migrations) are essentially SQL code versions that keeps track of your schema. When deploy with Postgres you will need to make sure you create and then run your migrations.

Locally create a migration

```bash
pnpm payload migrate:create
```

This creates the migration files you will need to push alongside with your new configuration.

On the server after building and before running `pnpm start` you will want to run your migrations

```bash
pnpm payload migrate
```

This command will check for any migrations that have not yet been run and try to run them and it will keep a record of migrations that have been run in the database.

### Docker

Alternatively, you can use [Docker](https://www.docker.com) to spin up this template locally. To do so, follow these steps:

1. Follow [steps 1 and 2 from above](#development), the docker-compose file will automatically use the `.env` file in your project root
1. Next run `docker-compose up`
1. Follow [steps 4 and 5 from above](#development) to login and create your first admin user

That's it! The Docker instance will help you get up and running quickly while also standardizing the development environment across your teams.

### Demo cleanup

The seed endpoint and sample fallback have been removed. After applying the Blog schema, use the two-stage cleanup command against the intended environment:

```sh
NODE_ENV=production node --env-file=.env.local --import=tsx/esm scripts/clear-demo.mts --plan /tmp/demo-plan.json
# Inspect the plan before applying it.
NODE_ENV=production node --env-file=.env.local --import=tsx/esm scripts/clear-demo.mts --apply /tmp/demo-plan.json
```

Plans identify known sample records and their last modification times. Changed records are rejected; assets used by retained published or draft content are excluded. Normal Payload deletion removes revisions, search entries, originals, and generated media. User accounts, forms, submissions, and service configuration are preserved. Storage credentials for the intended store must be available when deleting media. Redeploy afterward to refresh public caches.

If the operator has already purged the demo objects directly in Blob storage, pass `--storage-already-purged` to both planning and application. This explicit mode records that confirmation in the plan and removes only database records; it makes no Blob API calls and needs no Blob token.

## Questions

If you have any issues or questions, reach out to us on [Discord](https://discord.com/invite/payload) or start a [GitHub discussion](https://github.com/payloadcms/payload/discussions).

## Blog and media development

The public blog lives at `/blog`; its CMS collection is `blog`. The new site has no legacy `/posts` routes. The blog-identity migration discards the old demo posts and their revisions; review the destructive schema change before applying it to a populated environment. Public uploads and derivatives use the Blob `media/` prefix. CMS folders can add a further document prefix.

Tests use an isolated localhost PostgreSQL database, never the deployment credentials. Start it with:

```sh
docker run --detach --name www-personal-test-db --publish 127.0.0.1:54329:5432 --env POSTGRES_USER=website_test --env POSTGRES_PASSWORD=local-test-only --env POSTGRES_DB=website_test postgres:17-alpine
```

Run `pnpm test` on the supported Node 24 runtime. `TEST_DATABASE_URL` can select another localhost database ending in `_test`. Run `pnpm exec playwright install chromium` once for browser tests. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` optionally selects an already installed test browser. Tests reserve port 3000 and refuse to reuse another running server.

### Publishing media and attribution

Upload JPEG, PNG, WebP, AVIF, GIF, MP4, or WebM files up to 100 MiB. MP4 with H.264/AAC and WebM with VP8/VP9 are the intended browser formats; files are not transcoded. Images retain their original and generate CMS thumbnails, square crops, and a 1200×630 sharing crop. Next.js produces responsive display sizes at quality 75. Media blocks support decorative image use and captions. Video blocks provide controls, metadata-only preload, optional posters and labeled WebVTT caption URLs; autoplay is an explicit, muted opt-in. Cross-origin caption servers must permit CORS.

Each user has an optional Twitter/X handle. Set the owner's identified account to `@TheCTwelve` in Users; other accounts retain their own values. Public attribution exposes only the user ID, display name, and handle. Twitter's single creator field uses the first assigned author, omitting it when that author has no handle. Article structured data includes all named authors. Updating a profile invalidates the blog and feed cache.

Sharing images use the selected SEO media (a video's poster when selected), otherwise a blog hero image. Missing images produce no invented preview. Article canonical URLs, Open Graph data, and structured data use the configured public origin. Preview pages are marked noindex.

### Feeds, archives, and references

The latest 50 public entries appear with full content in RSS 2.0 (`/feed.xml`), Atom 1.0 (`/feed.atom`), and JSON Feed 1.1 (`/feed.json`). Stable entry IDs survive permalink changes. Feeds expose public author names and profile links, never account email addresses. Atom uses the site as its feed-level publisher when an entry has no assigned author. Drafts and future-dated entries are excluded. Feed responses are generated afresh so publication and profile changes are visible immediately.

Blog listings contain 12 entries per page, newest first with an ID tie-breaker. Category and author links lead to filtered archives. Date links lead to UTC year/month archives, which also support year-only URLs. Empty archives explain their state; invalid dates and pages return 404. Articles and listings expose `h-entry`, `h-feed`, and author `h-card` microformats.

`POST /webmention` accepts form-encoded `source` and `target` URLs for a published blog entry. Verification runs through Payload's durable jobs queue. Verified references remain hidden until approved in the Webmentions collection. Resubmission re-verifies the source while preserving its existing decision until verification finishes. Changed source content returns to moderation; unchanged sources retain their decision, and removed links become invalid. Public references show only a plain-text title and source link.

Publishing or changing an entry's outbound links queues Webmentions for up to 50 distinct external targets. Removed links also receive an update. Unchanged link sets do not enqueue duplicate work. Delivery records expose pending, sent, no-endpoint, failed, and canceled states; the retry control starts another attempt for a failed delivery. Delivery is at least once: a recipient can receive a duplicate if a worker loses its response after the recipient accepts it.

Next.js `after` starts queued work after the response, using the host's request-lifetime support. The existing daily Vercel Cron (`00:00 UTC`, authenticated with `CRON_SECRET`) runs due jobs as a fallback. Payload jobs retry failures with a 60-second exponential backoff and a retry budget of three; the actual next run depends on worker activity. Authenticated administrators can also run jobs through `/api/payload-jobs/run`. A daily fallback can mean a day of delay after an interrupted request or between retries.

Incoming submissions are limited in the database to 20 per client per hour and 200 site-wide per hour. Remote verification/discovery/delivery allows public HTTP(S) addresses only, pins validated DNS answers, checks every redirect, and caps requests at 8 seconds, three redirects, and 1 MiB of response data. Requests never forward visitor credentials. The submission body is capped at 8 KiB.

### Deploying the new base

The Blog migration intentionally drops the template posts and their revisions. Deploy these migrations together with the new code; applying them separately while the old app is serving would break its Posts queries. Use an isolated database and Blob store for preview deployments. The `ci` build runs migrations before building, so a preview pointed at the production database is not isolated.

After the new code and schema are live, run the demo cleanup plan against that environment, review its listed records and Blob objects, and apply that exact plan with the matching store credentials. The script explicitly deletes captured original and derivative Blob URLs, including old objects outside `media/`; it does not reconstruct their paths from the new adapter prefix. Retained pages, entries, and media protect their referenced assets. Set `@TheCTwelve` on the owner's account in Users. Refresh the deployment/cache after cleanup and verify the empty home, blog, feeds, CMS upload, and publishing flows.

Local integration and Chromium browser tests use the isolated test database. The separate development Blob smoke tests cover real CMS client uploads, replacements/deletes, responsive images, and keyboard video playback; they do not modify production content. Cross-browser video playback still depends on the uploaded codec and browser support.
