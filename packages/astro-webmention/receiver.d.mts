import type { Inbox, Job, Metadata } from './postgres.mjs'

type Store = Pick<Inbox, 'claim' | 'retry' | 'finish'>
type Check = (job: Job) => Promise<Metadata | null>
export interface ReceiverOptions {
  site: string
  accepts: (page: string) => boolean | Promise<boolean>
  inbox: () => Store & Pick<Inbox, 'enqueue'>
  waitUntil?: (work: Promise<unknown>) => void
  verify?: Check
}

export function createReceiver(options: ReceiverOptions): (request: Request) => Promise<Response>
export function targetIndex(manifestURL: string): (page: string) => Promise<boolean>
export function processOne(inbox: Store, id?: string, check?: Check): Promise<boolean>
