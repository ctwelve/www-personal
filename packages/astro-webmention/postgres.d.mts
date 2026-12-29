export interface Mention {
  source: string
  target: string
}
export interface Metadata {
  title: string
  author?: string
  date?: string
  excerpt?: string
}
export interface Job extends Mention {
  id: string
  job: string
}
export type State = 'unverified' | 'pending' | 'approved' | 'withdrawn' | 'rejected'
export interface Entry extends Mention {
  id: string
  revision: number
  state: State
}
export interface Inbox {
  init(): Promise<void>
  enqueue(source: string, target: string): Promise<{ id: string | null; limited: boolean }>
  claim(id?: string | null): Promise<Job | undefined>
  retry(job: Job): Promise<void>
  finish(job: Job, metadata: Metadata | null): Promise<void>
  inbox(): Promise<Array<Entry & { title: string | null; queued: boolean; failed: boolean }>>
  inspect(id: string): Promise<
    | (Entry & {
        metadata: Metadata | null
        submitted_at: Date
        due: Date | null
        attempts: number
      })
    | undefined
  >
  moderate(id: string, revision: string | number, decision: 'approved' | 'rejected'): Promise<void>
  block(host: string): Promise<void>
  recheck(id: string): Promise<void>
  published(): Promise<Array<Mention & Metadata>>
  baseline(entries: { source: string; version: string }[]): Promise<void>
  publications(): Promise<{ source: string; version: string | null }[]>
  claimPublication(source: string, version: string): Promise<string | undefined>
  finishPublication(source: string, generation: string, version: string | null): Promise<void>
  deliveries(source: string): Promise<Array<{ target: string; version: string }>>
  delivered(source: string, target: string, version: string | null): Promise<void>
}
export function neonInbox(site: string, connection?: string): Inbox
export function postgresInbox(
  site: string,
  query: (sql: string, args: unknown[]) => Promise<unknown[]>,
): Inbox
