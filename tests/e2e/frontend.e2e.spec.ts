import { test, expect } from '@playwright/test'

test.describe('Frontend', () => {
  test('can load homepage', async ({ page }) => {
    await page.goto('http://localhost:3000')
    await expect(page).toHaveTitle('cTwelve.net')
    const heading = page.locator('h1').first()
    await expect(heading).toHaveText('cTwelve.net')
    await expect(page.getByText('A new website is taking shape.')).toBeVisible()
  })
})
