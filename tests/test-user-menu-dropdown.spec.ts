import { test, expect } from '@playwright/test'

test('verify user menu dropdown works correctly', async ({ page }) => {
  console.log('🔐 Step 1: Sign in as user1@example.com')
  await page.goto('http://localhost:3003/stores/ahmed-grocery/auth/signin')
  await page.fill('input[name="email"]', 'user1@example.com')
  await page.fill('input[name="password"]', 'password123')
  await page.click('button[type="submit"]')

  await page.waitForURL('**/stores/ahmed-grocery', { timeout: 10000 })
  console.log('✅ Successfully redirected to store page')

  // Wait for page to fully load
  await page.waitForLoadState('networkidle')

  console.log('🔍 Step 2: Verify user avatar is visible')
  const userMenuButton = page.getByTestId('user-menu-button')
  await expect(userMenuButton).toBeVisible()
  console.log('✅ User menu button is visible')

  // Take screenshot before opening menu
  await page.screenshot({ path: 'test-output/menu-before-click.png' })

  console.log('🔍 Step 3: Click to open dropdown menu')
  await userMenuButton.click()
  await page.waitForTimeout(500)

  // Take screenshot after opening menu
  await page.screenshot({ path: 'test-output/menu-after-click.png' })

  console.log('🔍 Step 4: Verify dropdown content')

  // Check for user email
  const emailText = page.locator('text=user1@example.com')
  await expect(emailText).toBeVisible()
  console.log('✅ User email is displayed in dropdown')

  // Check for "Mes commandes" link
  const ordersLink = page.locator('a:has-text("Mes commandes")')
  await expect(ordersLink).toBeVisible()
  console.log('✅ Orders link is visible')

  // Check for sign-out button
  const signOutButton = page.getByTestId('sign-out-button')
  await expect(signOutButton).toBeVisible()
  console.log('✅ Sign-out button is visible')

  // Verify sign-out button text
  const signOutText = await signOutButton.textContent()
  console.log(`   Sign-out button text: "${signOutText?.trim()}"`)

  console.log('\n🎉 All tests passed! User menu is working correctly.')
})
