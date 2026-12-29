import { defineConfig } from 'astro/config'
import vercel from '@astrojs/vercel'
import webmentions from '@ctwelve/astro-webmention'

// Activate only after provisioning the inbox. Never point previews at production.
const receive =
  process.env.WEBMENTIONS_ENABLED === '1' &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production')

export default defineConfig({
  site: 'https://ctwelve.net',
  trailingSlash: 'always',
  adapter: receive ? vercel() : undefined,
  integrations: [
    webmentions({
      snapshot: './src/data/webmentions.json',
      sender: receive ? './src/send-webmentions.mjs' : undefined,
      receiver: receive ? './src/webmention.mjs' : undefined,
    }),
  ],
})
