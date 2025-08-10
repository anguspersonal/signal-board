import { Page } from '@playwright/test'
import axe from 'axe-core'

export async function runAxe(page: Page) {
  // Inject axe-core source directly into the page context
  await page.evaluate(axe.source)
  
  // Wait for axe to be available and run the analysis
  const results = await page.evaluate(() => {
    // @ts-ignore - axe-core types
    return (window as any).axe.run()
  })
  
  return results
}

export function assertA11y(results: any) {
  // For MVP testing, only fail on critical violations
  const criticalViolations = results.violations.filter((v: any) => v.impact === 'critical')
  
  if (criticalViolations.length > 0) {
    throw new Error(
      `Critical accessibility violations found:\n${JSON.stringify(criticalViolations, null, 2)}`
    )
  }
  
  // Log other violations for awareness but don't fail the test
  const otherViolations = results.violations.filter((v: any) => v.impact !== 'critical')
  if (otherViolations.length > 0) {
    console.log(`Found ${otherViolations.length} non-critical accessibility issues (MVP mode - not failing)`)
  }
}
