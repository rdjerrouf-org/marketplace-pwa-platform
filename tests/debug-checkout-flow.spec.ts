import { test, expect } from '@playwright/test'

test('debug checkout flow with user1@example.com', async ({ page }) => {
  // Collect all console logs
  const consoleLogs: string[] = []
  page.on('console', msg => {
    consoleLogs.push(`[${msg.type()}] ${msg.text()}`)
  })

  // Collect errors
  const errors: string[] = []
  page.on('pageerror', error => {
    errors.push(`PAGE ERROR: ${error.message}`)
    console.error('❌ Page Error:', error.message)
  })

  console.log('🔐 Step 1: Sign in as user1@example.com')
  await page.goto('http://localhost:3003/stores/ahmed-grocery/auth/signin')
  await page.fill('input[name="email"]', 'user1@example.com')
  await page.fill('input[name="password"]', 'password123')
  await page.click('button[type="submit"]')
  await page.waitForURL('**/stores/ahmed-grocery', { timeout: 10000 })
  console.log('✅ Signed in successfully')

  console.log('\n🛒 Step 2: Add products to cart')
  await page.waitForLoadState('networkidle')

  // Find and click "Add to Cart" buttons
  const addToCartButtons = page.locator('button:has-text("Ajouter"), button:has-text("أضف")')
  const buttonCount = await addToCartButtons.count()
  console.log(`   Found ${buttonCount} products`)

  if (buttonCount > 0) {
    // Add first product
    await addToCartButtons.first().click()
    await page.waitForTimeout(1000)
    console.log('   ✅ Added first product to cart')

    // Add second product if available
    if (buttonCount > 1) {
      await addToCartButtons.nth(1).click()
      await page.waitForTimeout(1000)
      console.log('   ✅ Added second product to cart')
    }
  }

  console.log('\n🛒 Step 3: Open cart sidebar')
  const cartButton = page.locator('button[aria-label*="Panier"], button[aria-label*="سلة"]')
  await cartButton.click()
  await page.waitForTimeout(1000)
  console.log('   ✅ Cart sidebar opened')

  await page.screenshot({ path: 'test-output/cart-opened.png', fullPage: true })

  console.log('\n💳 Step 4: Click checkout button')
  const checkoutButton = page.locator('button:has-text("Commander"), button:has-text("الدفع")')

  // Check if checkout button is visible
  const isVisible = await checkoutButton.isVisible()
  console.log(`   Checkout button visible: ${isVisible}`)

  if (isVisible) {
    console.log('   Clicking checkout button...')
    await checkoutButton.click()

    console.log('   Waiting for navigation...')
    try {
      await page.waitForURL('**/checkout**', { timeout: 5000 })
      console.log('   ✅ Navigated to checkout page')

      await page.screenshot({ path: 'test-output/checkout-page.png', fullPage: true })

      // Check URL
      const currentUrl = page.url()
      console.log(`   Current URL: ${currentUrl}`)

    } catch (e) {
      console.error('   ❌ Failed to navigate to checkout page')
      console.error(`   Error: ${e}`)

      // Check current URL
      const currentUrl = page.url()
      console.log(`   Still on: ${currentUrl}`)

      await page.screenshot({ path: 'test-output/checkout-failed.png', fullPage: true })
    }
  } else {
    console.log('   ❌ Checkout button not found')
  }

  console.log('\n📋 Console Logs (last 20):')
  consoleLogs.slice(-20).forEach(log => console.log(log))

  if (errors.length > 0) {
    console.log('\n❌ Errors encountered:')
    errors.forEach(error => console.log(error))
  }

  console.log('\n📸 Screenshots saved to test-output/')
})
