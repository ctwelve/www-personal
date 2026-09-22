# Deployment inputs and local output

`.gitignore` keeps dependencies, local environment files, framework output,
local uploads, design drafts in `output/`, and test artifacts out of future
commits. Sanitized `.env.example` and `.env.*.example` files are allowed. Ignore
rules do not remove files that are already tracked.

`.vercelignore` filters local source uploads through Vercel CLI. It excludes
agent tooling, docs, tests and their configuration, local credentials, and
scratch output. It retains `src/` (including migrations), `public/` production
assets, the lockfile, and the build/framework configuration. Vercel's default
CLI exclusions already cover `.git`, `node_modules`, and `.next`.

Git-triggered deployments use the committed repository; `.vercelignore` is not
a filter on Git checkout. Next.js determines which dependencies enter deployed
server functions. Keep draft media outside `public/`, which is website content.

`.prettierignore` and the flat ESLint configuration exclude generated or vendored
material from local tooling. ESLint 9 uses its `ignores` configuration rather
than an `.eslintignore` file. Documentation remains eligible for formatting.

The existing `vercel.json` cron configuration is independent of these rules.
