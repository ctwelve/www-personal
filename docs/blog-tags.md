# Blog tags

Tags are reusable topics, separate from broad Categories. Manage them in the
Payload **Tags** collection, then select them on a Blog entry's **Meta** tab.
Only Blog entries have a tag relationship for now.

Each tag has a name, a unique generated slug, and an optional description. Tags
are shared taxonomy records without a separate publishing workflow. Their names
and descriptions are public; assigning one to a draft does not publish the draft.

Published articles show their linked tags beneath the body. Tag archives live at
`/blog/tag/[slug]`, use the standard Blog pagination, and include only published,
non-future entries. The archive shows a description only when an editor supplied
one. Empty tags remain valid archives; unknown slugs return 404.

Names also appear in article Open Graph tags, metadata keywords, BlogPosting
structured data, `h-entry` categories, RSS/Atom categories, and JSON Feed tags.
Listing cards continue to show categories without repeating all tags.

Renaming a tag updates its display everywhere it is referenced. Slug changes
change the archive address; there is no tag redirect history. Deleting a tag
removes the relationship without deleting its Blog entries. Changes invalidate
the public Blog pages so renamed or deleted tags do not linger in cached articles.

## Deployment

`20260915_230510_blog_tags` adds the Tags table, indexes, and relationships for Blog
entries, saved versions, and CMS document locks. Existing entries start without
tags. The existing production build runs Payload migrations before Next.js builds.

Validation uses disposable local Postgres databases: tag creation and assignment
in the CMS, published-only archives, rename/delete behavior, metadata, all three
feed formats, and migration apply/rollback/reapply.
