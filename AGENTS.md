# cTwelve.net

This is an Astro static site. Keep the journal in Markdown and the interactive
pieces of Codex Corner independent of server APIs. Preserve existing URLs and
feed IDs. The publishing workflow uploads only the tested `dist/` directory.

Use `pnpm check`, `pnpm format:check` and `pnpm test` before pushing. Publishing
is a separate, explicit GitHub Actions dispatch from main. See README.md.

## Agent skills

### Issue tracker

Track issues and specs in GitHub Issues for ctwelve/www-personal.
Read `docs/agents/issue-tracker.md` before tracker operations.

### Triage labels

Use the five default triage labels.
Read `docs/agents/triage-labels.md` when triaging issues.

### Domain docs

Use a single-context layout.
Read `docs/agents/domain.md` before exploring the codebase.
