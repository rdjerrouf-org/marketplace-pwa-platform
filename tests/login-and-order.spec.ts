import { test, expect } from '@playwright/test'

test.describe('Login and Order Flow', () => {
  // NOTE: This test requires cart items to exist in the database
  // Run: node scripts/seed-test-cart.js before running this test
  test('User can log in and see the store page', async ({ page }) => {
    // Enable console logging
    page.on('console', msg => {
      console.log(`Browser:`, msg.text())
    })

    console.log('🧪 Starting login and order test')

    // Navigate to sign in page
    await page.goto('http://localhost:3001/stores/ahmed-grocery/auth/signin')
    await page.waitForLoadState('networkidle')
    console.log('🧪 On sign in page')

    // Fill in credentials
    await page.fill('input[name="email"]', 'testuser@test.com')
    await page.fill('input[name="password"]', 'password123')
    console.log('🧪 Filled credentials')

    // Submit
    await page.click('button[type="submit"]')
    console.log('🧪 Submitted form')

    // Wait for redirect
    await page.waitForURL('**/stores/ahmed-grocery', { timeout: 15000 })
    await page.waitForLoadState('networkidle')
    console.log('✅ Login successful! On store page')

    // Take a screenshot to see what's on the page
    await page.screenshot({ path: 'test-results/after-login.png', fullPage: true })
    console.log('📸 Screenshot saved')

    // Verify we're on the store page
    const url = page.url()
    expect(url).toContain('/stores/ahmed-grocery')
    console.log('✅ Verified on store page:', url)

    // Wait for products to load
    await page.waitForSelector('button:has-text("Ajouter au panier")', { timeout: 10000 })
    console.log('✅ Products loaded')

    // NOTE: Cart items must be in the database (cart_items table) for checkout to work
    // The UI cart (Zustand) is client-side only and not synced with the database yet
    // To add test cart items, run:
    // docker exec supabase_db_grocery-pwa-platform psql -U postgres -d postgres -c \
    //   "INSERT INTO cart_items (user_id, tenant_id, product_id, quantity) 
    //    VALUES ('USER_ID', 'TENANT_ID', 'PRODUCT_ID', QUANTITY);"
    console.log('🧪 Note: Assuming cart items exist in database for this test user')

    // Navigate to checkout
    console.log('🧪 Navigating to checkout page...')
    await page.goto('http://localhost:3001/stores/ahmed-grocery/checkout')
    await page.waitForURL('**/checkout', { timeout: 10000 })
    await page.waitForLoadState('networkidle')
    console.log('✅ On checkout page')

    // Take screenshot of checkout page
    await page.screenshot({ path: 'test-results/checkout-page.png', fullPage: true })
    console.log('📸 Checkout screenshot saved')

    // Fill in checkout form
    console.log('🧪 Filling checkout form...')

    // Customer name (might be pre-filled)
    const nameInput = page.locator('input[type="text"]').first()
    await nameInput.clear()
    await nameInput.fill('Test User')

    // Phone number
    await page.fill('input[type="tel"]', '0555123456')

    // Email (optional but needs valid format if provided)
    await page.fill('input[type="email"]', 'testuser@test.com')

    // Wilaya dropdown
    await page.selectOption('select', '16 - Alger')

    // Commune
    await page.locator('input[type="text"]').nth(1).fill('Bab Ezzouar')

    // Delivery address (textarea)
    await page.fill('textarea', 'Test Address, Rue de la Liberté, Building 5, Apartment 12')

    console.log('✅ Checkout form filled')

    // Take screenshot before submission
    await page.screenshot({ path: 'test-results/checkout-filled.png', fullPage: true })
    console.log('📸 Filled checkout screenshot saved')

    // Submit order
    console.log('🧪 Submitting order...')
    await page.click('button:has-text("Confirmer la commande")')

    // Wait for order confirmation page
    await page.waitForURL('**/orders/**', { timeout: 20000 })
    await page.waitForLoadState('networkidle')
    console.log('✅ Order placed successfully!')

    // Take screenshot of order confirmation
    await page.screenshot({ path: 'test-results/order-confirmation.png', fullPage: true })
    console.log('📸 Order confirmation screenshot saved')

    // Verify we're on order details page
    const orderNumber = await page.locator('text=/ORD-/').textContent()
    console.log(`✅ Order number: ${orderNumber}`)
    expect(orderNumber).toContain('ORD-')

    console.log('✅✅✅ Complete order flow test PASSED! ✅✅✅')
  })
})
