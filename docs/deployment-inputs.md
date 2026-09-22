# Deployment inputs and local output

`.gitignore` keeps dependencies, local environment files, framework output,
local uploads, design drafts in `output/`, and test artifacts out of future
commits. Sanitized `.env.example` and `.env.*.example` files are allowed. Ignore
rules do not remove files that are already tracked.

`.vercelignore` filters deployment source inputs, including this project's
Git-triggered deployments. It excludes agent tooling, docs, local credentials,
and scratch output. It retains `src/` (including migrations), `public/`
production assets, the lockfile, build/framework configuration, test sources,
and test runner configuration. Vercel's default CLI exclusions already cover
`.git`, `node_modules`, and `.next`.

Keep the test inputs together even when the deployment does not run tests:
the Next.js TypeScript check includes `vitest.setup.ts`, which imports
`tests/helpers/environment.ts`. Removing `tests/` alone produces TS2882 during
the build. A successful type check of the unfiltered working tree cannot catch
that missing-file error; validate deployment exclusions against a filtered copy.

Run `node scripts/check-deployment-inputs.mjs` before pushing exclusion changes.
It copies tracked working-tree files into a temporary directory, applies the
deployment ignore patterns, and runs the TypeScript check with local dependencies.
An optional argument selects another ignore file for before/after comparison.

Next.js determines which dependencies enter deployed server functions. Keeping
tests available for build-time checking does not by itself bundle them into
application functions. Keep draft media outside `public/`, which is website
content.

`.prettierignore` and the flat ESLint configuration exclude generated or vendored
material from local tooling. ESLint 9 uses its `ignores` configuration rather
than an `.eslintignore` file. Documentation remains eligible for formatting.

The existing `vercel.json` cron configuration is independent of these rules.
