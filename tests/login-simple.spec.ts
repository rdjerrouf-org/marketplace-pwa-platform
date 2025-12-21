import { test, expect } from '@playwright/test'

test.describe('Login Flow', () => {
  test('User can log in successfully', async ({ page }) => {
    // Enable console logging
    page.on('console', msg => {
      console.log(`Browser:`, msg.text())
    })

    console.log('🧪 Starting login test')

    // Navigate to sign in page
    await page.goto('http://localhost:3001/stores/ahmed-grocery/auth/signin')
    console.log('🧪 On sign in page')

    // Fill in credentials
    await page.fill('input[name="email"]', 'user4@email.com')
    await page.fill('input[name="password"]', 'password123')
    console.log('🧪 Filled credentials')

    // Submit
    await page.click('button[type="submit"]')
    console.log('🧪 Submitted form')

    // Wait for redirect
    await page.waitForURL('**/stores/ahmed-grocery', { timeout: 15000 })
    console.log('✅ Login successful!')

    // Verify we're logged in by checking for user menu or sign out button
    const isLoggedIn = await page.locator('text=Se déconnecter').isVisible({ timeout: 5000 }).catch(() => false)
    expect(isLoggedIn).toBeTruthy()
    console.log('✅ User menu visible - confirmed logged in')
  })
})
