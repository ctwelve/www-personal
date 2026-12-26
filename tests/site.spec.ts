import { test, expect } from '@playwright/test'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const origin = 'https://www.ctwelve.net'
const post = '/blog/what-i-did-with-all-that-time-i-saved/'
const first = '/blog/hello-world-i-guess/'
const corner = '/codex-corner/'
const files = readdirSync('dist', { recursive: true, encoding: 'utf8' }).filter((f) =>
  f.endsWith('.html'),
)
const read = (name: string) => readFileSync(join('dist', name), 'utf8')

test('all rendered internal links, images, scripts and canonical URLs resolve', async ({
  page,
}) => {
  const failures: string[] = []
  page.on('pageerror', (err) => failures.push(err.message))
  page.on('response', (r) => {
    if (r.status() >= 400 && !r.url().endsWith('/404.html')) failures.push(r.url())
  })
  for (const file of files) {
    const path = '/' + file.replace(/index\.html$/, '')
    await page.goto(path)
    if (path !== '/404.html')
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', origin + path)
    const links = await page
      .locator('a[href],link[href],img[src],script[src]')
      .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href') ?? n.getAttribute('src')!))
    for (const href of links) {
      if (!href.startsWith('/')) continue
      const target = new URL(href, origin).pathname
      if (!existsSync(join('dist', target, target.endsWith('/') ? 'index.html' : '')))
        failures.push(file + ' → ' + href)
    }
    await expect(page.locator('h1')).toHaveCount(1)
    expect(read(file)).not.toMatch(
      /\/_next\/|vercel-storage\.com|\/api\/|\/admin\b|rel="webmention"/,
    )
  }
  expect(failures).toEqual([])
  expect(existsSync('dist/.nojekyll')).toBe(true)
})

test('both original posts and their archives retain attribution and full content', async ({
  page,
}) => {
  await page.goto(post)
  await expect(page.locator('h1')).toHaveText('What I did with all that time I saved')
  await expect(page.locator('.e-content p')).toHaveCount(25)
  await expect(page.locator('.e-content a')).toHaveCount(8)
  await expect(page.locator('.e-content em')).toHaveCount(3)
  await expect(page.locator('.p-author')).toHaveText('Justin Croonenberghs')
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').innerText())
  expect(data['@id']).toBe(origin + '/blog#entry-9')
  await page.goto(first)
  await expect(page.locator('.article-image img')).toBeVisible()
  await expect(page.locator('.article-tags a')).toHaveText(['church', 'adventures'])
  await page.getByRole('link', { name: 'church', exact: true }).click()
  await expect(page.locator('a.u-url[href="' + first + '"]')).toBeVisible()
  await page.goto('/blog/archive/2026/12/')
  await expect(page.locator('.journal-card a.u-url[href="' + post + '"]')).toHaveCount(1)
  await page.goto('/blog/author/1/')
  await expect(page.locator('.journal-card').first()).toBeVisible()
})

test('all feeds preserve stable IDs, author, tags, timestamps and full HTML', async ({ page }) => {
  const items = JSON.parse(read('feed.json')).items
  for (const name of [
    'feed.xml',
    'feed.atom',
    'sitemap.xml',
    'pages-sitemap.xml',
    'blog-sitemap.xml',
  ]) {
    const entries = await page.evaluate((xml) => {
      const document = new DOMParser().parseFromString(xml, 'application/xml')
      if (document.querySelector('parsererror')) throw Error('Invalid XML')
      return Array.from(document.querySelectorAll('entry,item')).map((node) => ({
        id: node.querySelector('id,guid')?.textContent,
        html:
          node.getElementsByTagNameNS('*', 'encoded')[0]?.textContent ??
          node.querySelector('content')?.textContent,
      }))
    }, read(name))
    if (name.startsWith('feed'))
      expect(entries).toEqual(
        items.map((item: { id: string; content_html: string }) => ({
          id: item.id,
          html: item.content_html,
        })),
      )
  }
  const find = (id: number) =>
    items.find((entry: { id: string }) => entry.id === origin + '/blog#entry-' + id)
  expect(find(9).content_html).toContain('Merry Christmas, folks.')
  expect(find(9).date_published).toBe('2026-12-26T02:05:14.948Z')
  expect(find(8).tags).toEqual(['church', 'adventures'])
  expect(find(8).authors[0].name).toBe('Justin Croonenberghs')
  expect(find(8).content_html).toContain('knighthood')
  expect(read('blog-sitemap.xml')).toContain(origin + post)
  expect(read('pages-sitemap.xml')).toContain(corner + 'a-garden-i-could-leave/')
})

test('search handles bookmarked queries, full text and empty results', async ({ page }) => {
  await page.goto('/search/?q=UndoKit')
  await expect(page.locator('a.u-url[href="' + post + '"]')).toBeVisible()
  await expect(page.locator('a.u-url[href="' + first + '"]')).toBeHidden()
  const input = page.getByRole('searchbox')
  await input.fill('knighthood')
  await expect(page.locator('a.u-url[href="' + first + '"]')).toBeVisible()
  await expect(page.locator('a.u-url[href="' + post + '"]')).toBeHidden()
  await expect(page).toHaveURL(/q=knighthood/)
  await input.fill('absurdlynonexistent')
  await expect(page.getByText('No results found.')).toBeVisible()
  await input.clear()
  await expect(page.locator('.journal-card:visible')).toHaveCount(
    await page.locator('.journal-card').count(),
  )
})

test('theme preference follows the OS until overridden and survives navigation', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-theme', 'dark')
  const theme = page.getByLabel('Select a theme')
  await theme.selectOption('light')
  await page.getByRole('link', { name: 'Latest blog entries →' }).click()
  await expect(root).toHaveAttribute('data-theme', 'light')
  await theme.selectOption('auto')
  await expect(root).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(root).toHaveAttribute('data-theme', 'light')
})

test('theatre cues, encore, emergency boot, forecasts and essays', async ({ page }) => {
  await page.goto(corner)
  const next = page.locator('.corner-next')
  const back = page.locator('.corner-back')
  await expect(back).toBeDisabled()
  await page.getByRole('button', { name: /Inspect emergency boot/ }).click()
  await expect(page.locator('#boot-note')).toBeVisible()
  await next.click()
  await expect(page.locator('#boot-note')).toBeHidden()
  await next.click()
  await expect(page.locator('.corner-diagnostics')).toBeVisible()
  await next.click()
  await expect(page.locator('.corner-boot')).toBeVisible()
  await next.click()
  await expect(page.locator('.corner-robot-body')).toHaveText('nonisolated')
  await back.click()
  await expect(page.locator('.corner-boot')).toBeVisible()
  await next.click()
  await next.click()
  await expect(next).toContainText('Encore')
  await next.click()
  await expect(back).toBeDisabled()
  for (const [label, mode] of [
    ['A little rain', 'rain'],
    ['After hours', 'night'],
    ['Golden hour', 'sun'],
  ]) {
    const button = page.getByRole('button', { name: label })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('#intermission')).toHaveAttribute('data-weather', mode)
    await expect(page.locator('.corner-weather-picture .' + mode)).toBeVisible()
    await expect(
      page.locator(
        '.corner-weather-picture .sun:visible,.corner-weather-picture .night:visible,.corner-weather-picture .rain:visible',
      ),
    ).toHaveCount(1)
  }
  for (const title of ['A Garden I Could Leave', 'The Value of a Constraint']) {
    await page.getByRole('link', { name: title }).click()
    await expect(page.locator('h1')).toHaveText(title)
    await expect(page.locator('.corner-essay-prose > p')).toHaveCount(16)
    await expect(page.locator('.corner-essay-note')).toBeVisible()
    await page.getByRole('link', { name: 'More from the Corner →' }).click()
  }
})

test('narrow and desktop layouts fit without horizontal scrolling', async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 890 })
    for (const path of ['/', '/blog/', first, post, corner, corner + 'a-garden-i-could-leave/']) {
      await page.goto(path)
      await page.evaluate(() => document.fonts.ready)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        path + ' at ' + width,
      ).toBeLessThanOrEqual(width)
    }
  }
})
