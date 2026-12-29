import type { Inbox } from './postgres.mjs'
export function publishUpdates(options: {
  site: string
  inbox: Inbox
  entries: { source: string; version: string }[]
}): Promise<{
  checked: number
  changed: number
  accepted: number
  unsupported: number
  failed: number
}>
