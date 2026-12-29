// Fingerprint the Markdown (including frontmatter), independent of regenerated
// link cards, typography, moderation decisions or changes in Astro's HTML.
const files = import.meta.glob<string>(['/src/content/blog/*.md', '/src/pages/codex-corner/*.md'], {
  query: '?raw',
  import: 'default',
})

export async function revision(path: string) {
  const key = path.startsWith('/blog/') ? '/src/content' : '/src/pages'
  const read = files[key + path.replace(/\/$/, '') + '.md']
  if (!read) throw new Error('No Webmention source for ' + path)
  const content = new TextEncoder().encode((await read()).replace(/\r\n/g, '\n'))
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', content))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}
