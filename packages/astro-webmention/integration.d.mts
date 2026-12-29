import type { AstroIntegration } from 'astro'

export interface WebmentionOptions {
  snapshot?: string
  receiver?: string | URL
  path?: string
}

export default function webmentions(options?: WebmentionOptions): AstroIntegration
export function writeTargets(
  dir: URL,
  settings: {
    site: string
    endpoint: string
    manifest: string
  },
): Promise<void>
