import { test, expect } from '@playwright/test'

// Placeholder e2e to exercise comment page load
// In a full environment this would interact with the thread UI

test('homepage renders for comments flow', async ({ page }) => {
  await page.goto('/')
  expect(await page.textContent('body')).toBeTruthy()
})
