import { test, expect } from '@playwright/test'
import { runAxe, assertA11y } from '../utils/axe-helper'

test.describe('Accessibility Smoke Tests', () => {
  test('homepage meets accessibility standards', async ({ page }) => {
    await page.goto('/')
    const results = await runAxe(page)
    assertA11y(results)
  })

  test('dashboard meets accessibility standards', async ({ page }) => {
    await page.goto('/dashboard')
    const results = await runAxe(page)
    assertA11y(results)
  })

  test('startups page meets accessibility standards', async ({ page }) => {
    await page.goto('/startups')
    const results = await runAxe(page)
    assertA11y(results)
  })
})
