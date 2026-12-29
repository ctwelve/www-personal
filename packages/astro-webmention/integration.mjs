import { readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { parse } from 'parse5'
import { pageURL, publicRecord } from './urls.mjs'

const virtual = 'virtual:astro-webmention'

// Only rendered HTML documents that explicitly advertised this receiver are targets.
// Derive the public index from the finished build, never the source tree.
export async function writeTargets(dir, { site, endpoint, manifest }) {
  const targets = new Set()
  const root = fileURLToPath(dir)
  for (const file of await readdir(root, { recursive: true })) {
    if (!file.endsWith('.html')) continue
    const html = await readFile(join(root, file), 'utf8')
    if (!html.includes('webmention')) continue
    const doc = parse(html)
    const head = doc.childNodes
      .find((n) => n.tagName === 'html')
      .childNodes.find((n) => n.tagName === 'head')
    const links = head.childNodes
      .filter((n) => n.tagName === 'link')
      .map((n) => Object.fromEntries(n.attrs.map((a) => [a.name, a.value])))
    if (!links.some((l) => l.rel === 'webmention' && l.href === endpoint)) continue
    const target = pageURL(links.find((l) => l.rel === 'canonical')?.href, site)
    if (!target) throw Error('Webmention needs a canonical site URL in ' + file)
    targets.add(target)
  }
  await writeFile(new URL(manifest, dir), JSON.stringify([...targets].sort()) + '\n')
}

/**
 * @param {{snapshot?:string, receiver?:string | URL, path?:string}} [options]
 * @returns {import('astro').AstroIntegration}
 */
export default function webmentions({
  snapshot = './webmentions.json',
  receiver,
  path = '/api/webmention',
} = {}) {
  let settings
  return {
    name: '@ctwelve/astro-webmention',
    hooks: {
      'astro:config:setup'({ config, injectRoute, addWatchFile, updateConfig }) {
        if (!config.site) throw Error('Set Astro site for Webmentions')
        if (!/^\/[\w-]+(?:\/[\w-]+)*$/.test(path)) throw Error('Use a route like /api/webmention')
        const site = new URL(config.site).origin
        const base = new URL(config.base.replace(/\/?$/, '/'), site)
        const route = path.slice(1) + (config.trailingSlash === 'always' ? '/' : '')
        const endpoint = receiver ? new URL(route, base).href : null
        settings = { site, endpoint, manifest: 'webmention-targets.json' }
        if (receiver) {
          injectRoute({
            pattern: path,
            entrypoint: new URL(receiver, config.root),
            prerender: false,
          })
        }
        const file = new URL(snapshot, config.root)
        addWatchFile(file)
        const options = { site, endpoint, manifestURL: new URL(settings.manifest, base).href }
        updateConfig({
          vite: {
            plugins: [
              {
                name: 'astro-webmention:public',
                resolveId(id) {
                  if (id === virtual) return '\0' + id
                },
                async load(id) {
                  if (id !== '\0' + virtual) return
                  this.addWatchFile(fileURLToPath(file))
                  const data = JSON.parse(await readFile(file, 'utf8'))
                  const approved = data.map((row) => publicRecord(row, site))
                  return `export const settings = ${JSON.stringify(options)}
                        export const approved = ${JSON.stringify(approved)}`
                },
              },
            ],
          },
        })
      },
      async 'astro:config:done'({ injectTypes }) {
        injectTypes({
          filename: 'webmention.d.ts',
          content: await readFile(new URL('./virtual.d.ts', import.meta.url), 'utf8'),
        })
      },
      async 'astro:build:generated'({ dir }) {
        if (settings.endpoint) await writeTargets(dir, settings)
      },
    },
  }
}
