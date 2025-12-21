import { test, expect } from '@playwright/test'

test('debug login flow for user1@example.com', async ({ page }) => {
  // Collect console logs
  const consoleLogs: string[] = []
  page.on('console', msg => {
    consoleLogs.push(`[${msg.type()}] ${msg.text()}`)
  })

  // Collect network errors
  page.on('requestfailed', request => {
    consoleLogs.push(`[NETWORK FAIL] ${request.url()} - ${request.failure()?.errorText}`)
  })

  console.log('🔍 Navigating to sign-in page...')
  await page.goto('http://localhost:3003/stores/ahmed-grocery/auth/signin')

  console.log('🔍 Waiting for page to load...')
  await page.waitForLoadState('networkidle')

  // Check if form exists
  const emailInput = page.locator('input[name="email"]')
  const passwordInput = page.locator('input[name="password"]')
  const submitButton = page.locator('button[type="submit"]')

  await expect(emailInput).toBeVisible()
  await expect(passwordInput).toBeVisible()
  await expect(submitButton).toBeVisible()

  console.log('🔍 Filling in credentials...')
  await emailInput.fill('user1@example.com')
  await passwordInput.fill('password123')

  console.log('🔍 Submitting form...')
  await submitButton.click()

  // Wait for navigation or error
  console.log('🔍 Waiting for response...')
  await page.waitForTimeout(3000) // Wait 3 seconds to see what happens

  // Check current URL
  const currentUrl = page.url()
  console.log('🔍 Current URL after login:', currentUrl)

  // Check for error messages
  const errorMessage = await page.locator('.bg-red-50').textContent().catch(() => null)
  if (errorMessage) {
    console.log('❌ Error message displayed:', errorMessage)
  }

  // Check cookies
  const cookies = await page.context().cookies()
  console.log('🔍 Cookies:', cookies.map(c => `${c.name}=${c.value.substring(0, 20)}...`))

  // Print all console logs
  console.log('\n📋 Console Logs:')
  consoleLogs.forEach(log => console.log(log))

  // Check if we're logged in by looking for user menu or logout button
  const userMenu = await page.locator('[data-testid="user-menu"]').count()
  const signOutButton = await page.locator('text=/se déconnecter|sign out|تسجيل الخروج/i').count()

  console.log('🔍 User menu found:', userMenu > 0)
  console.log('🔍 Sign out button found:', signOutButton > 0)

  // Take a screenshot
  await page.screenshot({ path: 'test-output/login-debug.png', fullPage: true })
  console.log('📸 Screenshot saved to test-output/login-debug.png')
})
