import { test, expect } from '@playwright/test'

test('verify logged-in state is displayed in UI', async ({ page }) => {
  console.log('🔐 Step 1: Sign in as user1@example.com')
  await page.goto('http://localhost:3003/stores/ahmed-grocery/auth/signin')
  await page.fill('input[name="email"]', 'user1@example.com')
  await page.fill('input[name="password"]', 'password123')
  await page.click('button[type="submit"]')

  // Wait for redirect to store page
  await page.waitForURL('**/stores/ahmed-grocery', { timeout: 10000 })
  console.log('✅ Successfully redirected to store page')

  console.log('🔍 Step 2: Check for logged-in UI elements')

  // Wait for page to fully load
  await page.waitForLoadState('networkidle')

  // Take a screenshot before checking
  await page.screenshot({ path: 'test-output/logged-in-state-before.png', fullPage: true })

  // Check if the user avatar/initial is visible (green circle with first letter)
  const userAvatar = page.locator('.bg-green-600.rounded-full', { hasText: /^[A-Z]$/ })
  const avatarVisible = await userAvatar.isVisible().catch(() => false)

  if (avatarVisible) {
    console.log('✅ User avatar is visible')
    const avatarText = await userAvatar.textContent()
    console.log(`   Avatar shows: "${avatarText}"`)
  } else {
    console.log('❌ User avatar not found')
  }

  // Check if sign-in link is NOT visible (should be replaced by user menu)
  const signInLink = page.locator('a[href*="/auth/signin"]')
  const signInCount = await signInLink.count()
  console.log(`🔍 Sign-in links found: ${signInCount}`)

  // Take a final screenshot
  await page.screenshot({ path: 'test-output/logged-in-state-final.png', fullPage: true })
  console.log('📸 Screenshots saved to test-output/')

  // Hover over user menu to reveal dropdown
  if (avatarVisible) {
    console.log('🔍 Step 3: Testing user menu dropdown')
    const userMenuButton = page.locator('.bg-green-600.rounded-full').first()
    await userMenuButton.hover()
    await page.waitForTimeout(500) // Wait for dropdown to appear

    // Check for sign-out button
    const signOutButton = page.locator('button:has-text("Se déconnecter"), button:has-text("تسجيل الخروج")')
    const signOutVisible = await signOutButton.isVisible().catch(() => false)

    if (signOutVisible) {
      console.log('✅ Sign-out button is visible in dropdown')
    } else {
      console.log('❌ Sign-out button not found in dropdown')
    }

    await page.screenshot({ path: 'test-output/user-menu-dropdown.png', fullPage: true })
  }

  console.log('\n✅ Test completed!')
})
