#!/usr/bin/env node
import { writeFile, rename } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { neonInbox } from './postgres.mjs'
import { processOne } from './verify.mjs'
import { outgoing } from './outbox.mjs'
import { sourceURL } from './urls.mjs'

const help = `astro-webmention --site https://your.site [--snapshot webmentions.json] COMMAND
  init                  Create the private tables and indexes (idempotent)
  inbox                 List pending, queued and failed items
  inspect ID            Read the full candidate and its revision
  verify                Process up to 20 due jobs, including interrupted work
  recheck ID            Queue a fresh verification
  approve ID.REVISION   Approve the version you inspected
  reject ID.REVISION    Reject or revoke a response
  block HOST            Reject existing and future submissions from an exact host
  export                Atomically replace the public JSON with approved responses
  outbox URL            Preview outgoing changes for a canonical, live essay
  send URL              Discover and notify recipients of those changes
Database commands use DATABASE_URL. Only send contacts other publishers.`

async function main() {
  const {
    values,
    positionals: [command, arg, ...extra],
  } = parseArgs({
    options: {
      site: { type: 'string' },
      snapshot: { type: 'string', default: 'webmentions.json' },
    },
    allowPositionals: true,
  })
  if (!command || command === 'help') return console.log(help)
  if (!values.site || extra.length) throw Error(help)
  const site = new URL(values.site).origin
  const inbox = neonInbox(site)
  const print = (data) => console.log(JSON.stringify(data, null, 2))
  if (['inspect', 'recheck'].includes(command) && !/^\d+$/.test(arg)) throw Error('Supply an ID')
  if (['init', 'inbox', 'verify', 'export'].includes(command) && arg) throw Error(help)
  switch (command) {
    case 'init':
      await inbox.init()
      return console.log('Inbox ready for ' + site)
    case 'inbox':
      return print(await inbox.inbox())
    case 'inspect': {
      const row = await inbox.inspect(arg)
      if (!row) throw Error('No such submission')
      return print({ reference: row.id + '.' + row.revision, ...row })
    }
    case 'verify': {
      let count = 0
      while (count < 20 && (await processOne(inbox))) count++
      return console.log('Jobs processed:', count)
    }
    case 'recheck':
      await inbox.recheck(arg)
      return console.log('Queued. Run verify to process the request.')
    case 'approve':
    case 'reject': {
      if (!/^\d+\.\d+$/.test(arg))
        throw Error('Include the revision from inspect, for example 42.1')
      const [id, revision] = arg.split('.')
      await inbox.moderate(id, revision, command === 'approve' ? 'approved' : 'rejected')
      break
    }
    case 'block': {
      if (!arg || sourceURL('https://' + arg)?.hostname !== arg)
        throw Error('Supply a lowercase host')
      await inbox.block(arg)
      break
    }
    case 'send':
    case 'outbox': {
      const result = await outgoing({ site, source: arg, inbox, send: command === 'send' })
      print(result)
      if (result.some((item) => item.status === 'failed')) process.exitCode = 1
      return
    }
    case 'export': {
      const rows = await inbox.published()
      const file = values.snapshot
      const tmp = file + '.' + process.pid + '.tmp'
      await writeFile(tmp, JSON.stringify(rows, null, 2) + '\n', { flag: 'wx' })
      await rename(tmp, file)
      return console.log(
        'Exported %d responses to %s. Review before publishing.',
        rows.length,
        file,
      )
    }
    default:
      throw Error(help)
  }
  console.log('Saved privately. Run export to update the public snapshot.')
}

main().catch((error) => {
  // Never print connection strings, SQL parameters or raw driver errors.
  console.error(
    error.constructor === Error
      ? error.message
      : 'Inbox command failed. Check configuration and schema.',
  )
  process.exitCode = 1
})
