import { defineConfig } from 'astro/config'

export default defineConfig({
  site: 'https://www.ctwelve.net',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
})
