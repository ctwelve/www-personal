import { outgoing } from './outbox.mjs'
import { pageURL } from './urls.mjs'

// Only accept the canonical URLs from the live site. The caller can trigger a
// reconciliation, never supply a source, a destination or a notification body.
export async function publishUpdates({ site, inbox, entries, read, post }) {
  if (
    !Array.isArray(entries) ||
    entries.some(
      ({ source, version }) =>
        !source || pageURL(source, site) !== source || !/^[a-f0-9]{64}$/.test(version),
    )
  )
    throw Error('Invalid publication index')
  const previous = new Map((await inbox.publications()).map((p) => [p.source, p.version]))
  const stats = { checked: entries.length, changed: 0, accepted: 0, unsupported: 0, failed: 0 }
  for (const { source, version } of entries) {
    if (previous.get(source) === version) continue
    const generation = await inbox.claimPublication(source, version)
    if (!generation) continue
    stats.changed++
    let completed = false
    try {
      const results = await outgoing({
        site,
        source,
        inbox,
        send: true,
        expectedVersion: version,
        read,
        post,
      })
      for (const { status } of results) {
        if (status === 'accepted') stats.accepted++
        else if (status === 'no endpoint') stats.unsupported++
        else stats.failed++
      }
      completed = results.every((item) => item.status !== 'failed')
    } catch {
      stats.failed++
    } finally {
      // Failed sources can be retried. Successful targets already have receipts.
      await inbox.finishPublication(source, generation, completed ? version : null)
    }
  }
  return stats
}
