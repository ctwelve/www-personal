import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { neon } from '@neondatabase/serverless'
import { publicRecord } from './urls.mjs'

const fingerprint = (source, target) =>
  createHash('sha256')
    .update(JSON.stringify([source, target]))
    .digest('hex')

export function neonInbox(site, connection = process.env.DATABASE_URL) {
  if (!connection) throw Error('No inbox database configured')
  const sql = neon(connection)
  return postgresInbox(site, (text, args) => sql.query(text, args))
}

// query(text, parameters) returns an array of rows. The same statements run in
// Neon over HTTP, ordinary Postgres and the in-process Postgres test database.
export function postgresInbox(site, query) {
  if (new URL(site).origin !== site) throw Error('Use the canonical origin as site')
  const run = (sql, ...args) => query(sql, [site, ...args])
  return {
    async init() {
      const script = await readFile(new URL('./schema.sql', import.meta.url), 'utf8')
      for (const ddl of script.trim().split(/;\s*\n/)) if (ddl.trim()) await query(ddl, [])
    },

    async enqueue(source, target) {
      const host = new URL(source).hostname
      const key = fingerprint(source, target)
      // Soft caps for new work. A suppressed duplicate or rejected URL gets the
      // same public response as a new item, without disclosing moderation state.
      const [row] = await run(
        `
        WITH recent AS (
          SELECT count(*) AS total, count(*) FILTER (WHERE host = $2) AS per_host
          FROM webmention_inbox WHERE site = $1 AND submitted_at > now() - interval '1 minute'
        ), inserted AS (
          INSERT INTO webmention_inbox (site, host, fingerprint, source, target)
          SELECT $1, $2, $3, $4, $5 FROM recent WHERE total < 60 AND per_host < 10
            AND NOT EXISTS (SELECT 1 FROM webmention_blocks WHERE site = $1 AND host = $2)
          ON CONFLICT (site, fingerprint) DO UPDATE
            SET due = now(), attempts = 0, submitted_at = now()
            WHERE webmention_inbox.state <> 'rejected'
              AND webmention_inbox.due IS NULL
              AND webmention_inbox.submitted_at < now() - interval '1 minute'
          RETURNING id
        )
        SELECT (SELECT id::text FROM inserted) AS id, total >= 60 OR per_host >= 10 AS limited
        FROM recent`,
        host,
        key,
        source,
        target,
      )
      return row
    },

    // A claim expires if a background task is interrupted. The job counter
    // prevents a stale result from overwriting a more recent verification.
    async claim(id = null) {
      const [job] = await run(
        `
        UPDATE webmention_inbox SET due = now() + interval '1 minute',
          attempts = attempts + 1, job = job + 1
        WHERE id = (
          SELECT id FROM webmention_inbox
          WHERE site = $1 AND due <= now() AND ($2::bigint IS NULL OR id = $2)
            AND state <> 'rejected'
          ORDER BY due, id LIMIT 1 FOR UPDATE SKIP LOCKED
        ) RETURNING id::text, job::text, source, target`,
        id,
      )
      return job
    },

    async retry({ id, job }) {
      await run(
        `UPDATE webmention_inbox
        SET due = CASE WHEN attempts < 4 THEN now() + interval '15 minutes' * attempts END
        WHERE site = $1 AND id = $2 AND job = $3 AND due IS NOT NULL`,
        id,
        job,
      )
    },

    async finish({ id, job }, metadata) {
      // A changed document needs a fresh review. An unchanged one keeps its
      // approval. A confirmed removal disappears from the next export.
      await run(
        `UPDATE webmention_inbox SET due = NULL, attempts = 0,
        state = CASE WHEN $4::jsonb IS NULL THEN 'withdrawn'
                     WHEN metadata IS DISTINCT FROM $4::jsonb THEN 'pending'
                     ELSE state END,
        revision = revision + CASE WHEN metadata IS DISTINCT FROM $4::jsonb THEN 1 ELSE 0 END,
        metadata = $4::jsonb
        WHERE site = $1 AND id = $2 AND job = $3 AND due IS NOT NULL`,
        id,
        job,
        metadata ? JSON.stringify(metadata) : null,
      )
    },

    async inbox() {
      return run(`SELECT id::text, revision, state, source, target, metadata->>'title' AS title,
          due IS NOT NULL AS queued, attempts >= 4 AND due IS NULL AS failed
        FROM webmention_inbox WHERE site = $1 AND
          (state = 'pending' OR due IS NOT NULL OR attempts >= 4)
        ORDER BY submitted_at, webmention_inbox.id`)
    },

    async inspect(id) {
      const [row] = await run(
        `SELECT id::text, revision, state, source, target, metadata,
        submitted_at, due, attempts FROM webmention_inbox WHERE site = $1 AND id = $2`,
        id,
      )
      return row
    },

    async moderate(id, revision, decision) {
      if (!['approved', 'rejected'].includes(decision)) throw Error('Invalid decision')
      const rows = await run(
        `UPDATE webmention_inbox
        SET state = $4, due = NULL, attempts = 0, job = job + 1, revision = revision + 1
        WHERE site = $1 AND id = $2 AND revision = $3
          AND ((state = 'pending' AND due IS NULL) OR
               ($4 = 'rejected' AND state <> 'rejected'))
        RETURNING id`,
        id,
        revision,
        decision,
      )
      if (!rows.length) throw Error('No eligible revision. Inspect the current submission first.')
    },

    async block(host) {
      await run(
        `WITH blocked AS (
        INSERT INTO webmention_blocks (site, host) VALUES ($1, $2) ON CONFLICT DO NOTHING
      ) UPDATE webmention_inbox SET state = 'rejected', due = NULL, attempts = 0,
          revision = revision + 1, job = job + 1 WHERE site = $1 AND host = $2`,
        host,
      )
    },

    async recheck(id) {
      const rows = await run(
        `UPDATE webmention_inbox SET due = now(), attempts = 0
        WHERE site = $1 AND id = $2 AND state <> 'rejected' AND due IS NULL RETURNING id`,
        id,
      )
      if (!rows.length) throw Error('Item is missing, already queued or rejected')
    },

    // The publication cursor is distinct from successful deliveries. The first
    // deployment can adopt existing posts without pretending they were sent.
    async baseline(entries) {
      await run(
        `INSERT INTO webmention_publications(site, source, version)
        SELECT $1, p.source, p.version
        FROM jsonb_to_recordset($2::jsonb) AS p(source text, version text)
        ON CONFLICT (site, source) DO NOTHING`,
        JSON.stringify(entries),
      )
    },

    publications() {
      return run('SELECT source, version FROM webmention_publications WHERE site = $1')
    },

    async claimPublication(source, version) {
      const [row] = await run(
        `
        INSERT INTO webmention_publications AS p(site, source, lease_until, generation)
        VALUES ($1, $2, now() + interval '6 minutes', 1)
        ON CONFLICT (site, source) DO UPDATE
          SET lease_until = excluded.lease_until, generation = p.generation + 1
          WHERE p.version IS DISTINCT FROM $3 AND (p.lease_until IS NULL OR p.lease_until < now())
        RETURNING generation::text`,
        source,
        version,
      )
      return row?.generation
    },

    async finishPublication(source, generation, version) {
      await run(
        `UPDATE webmention_publications SET version = coalesce($4,version), lease_until = NULL
        WHERE site = $1 AND source = $2 AND generation = $3 AND lease_until IS NOT NULL`,
        source,
        generation,
        version,
      )
    },

    deliveries(source) {
      return run(
        'SELECT target, version FROM webmention_outbox WHERE site = $1 AND source = $2',
        source,
      )
    },

    async delivered(source, target, version) {
      const key = fingerprint(source, target)
      if (!version) {
        await run('DELETE FROM webmention_outbox WHERE site = $1 AND fingerprint = $2', key)
        return
      }
      await run(
        `INSERT INTO webmention_outbox(site, fingerprint, source, target, version)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (site, fingerprint) DO UPDATE SET version = EXCLUDED.version`,
        key,
        source,
        target,
        version,
      )
    },

    async published() {
      const rows = await run(`SELECT source, target, metadata FROM webmention_inbox
        WHERE site = $1 AND state = 'approved' ORDER BY id`)
      return rows.map(({ source, target, metadata }) =>
        publicRecord({ ...metadata, source, target }, site),
      )
    },
  }
}
