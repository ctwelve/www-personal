import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://127.0.0.1:4349', trace: 'retain-on-failure', reducedMotion: 'reduce' },
  webServer: {
    command: 'astro preview --ignore-lock --port 4349 --host 127.0.0.1',
    url: 'http://127.0.0.1:4349',
    reuseExistingServer: false,
  },
})
