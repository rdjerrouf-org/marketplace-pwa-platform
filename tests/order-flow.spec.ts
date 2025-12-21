import { test, expect } from '@playwright/test'

test.describe('Complete Order Flow', () => {
  test('User can log in and place an order', async ({ page }) => {
    // Enable console logging to see our debug messages
    page.on('console', msg => {
      if (msg.type() === 'log' || msg.type() === 'error') {
        console.log(`Browser Console [${msg.type()}]:`, msg.text())
      }
    })

    console.log('🧪 Test: Starting complete order flow test')

    // 1. Navigate to store homepage
    console.log('🧪 Test: Navigating to Ahmed Grocery homepage')
    await page.goto('http://localhost:3001/stores/ahmed-grocery')
    await expect(page).toHaveTitle(/Grocery/)

    // 2. Go to sign in page
    console.log('🧪 Test: Clicking sign in button')
    await page.click('text=Se connecter')
    await page.waitForURL('**/auth/signin')
    console.log('🧪 Test: On sign in page')

    // 3. Fill in login credentials
    console.log('🧪 Test: Filling in credentials')
    await page.fill('input[name="email"]', 'user4@email.com')
    await page.fill('input[name="password"]', 'password123')

    // 4. Submit login form
    console.log('🧪 Test: Submitting login form')
    await page.click('button[type="submit"]')

    // 5. Wait for redirect to store homepage after successful login
    console.log('🧪 Test: Waiting for redirect after login')
    await page.waitForURL('**/stores/ahmed-grocery', { timeout: 10000 })
    console.log('🧪 Test: Successfully logged in and redirected')

    // 6. Wait for products to load
    await page.waitForSelector('[data-testid="product-grid"]', { timeout: 10000 })
    console.log('🧪 Test: Products loaded')

    // 7. Add first product to cart
    console.log('🧪 Test: Adding first product to cart')
    const firstAddButton = page.locator('button:has-text("Ajouter au panier")').first()
    await firstAddButton.click()

    // Wait for the button to change to quantity controls
    await page.waitForSelector('button:has(svg)', { timeout: 5000 })
    console.log('🧪 Test: First product added to cart')

    // 8. Increase quantity of first product
    console.log('🧪 Test: Increasing quantity')
    const plusButton = page.locator('button').filter({ has: page.locator('svg') }).filter({ hasText: '' }).first()
    await plusButton.click()
    await page.waitForTimeout(500) // Wait for state update
    console.log('🧪 Test: Quantity increased')

    // 9. Add second product to cart
    console.log('🧪 Test: Adding second product to cart')
    const secondAddButton = page.locator('button:has-text("Ajouter au panier")').first()
    await secondAddButton.click()
    await page.waitForTimeout(500)
    console.log('🧪 Test: Second product added to cart')

    // 10. Open cart sidebar
    console.log('🧪 Test: Opening cart sidebar')
    await page.click('button:has-text("Panier")')
    await page.waitForSelector('text=Votre Panier', { timeout: 5000 })
    console.log('🧪 Test: Cart sidebar opened')

    // 11. Verify cart has items
    const cartItemsCount = await page.locator('[data-testid="cart-item"]').count()
    console.log(`🧪 Test: Cart has ${cartItemsCount} unique items`)
    expect(cartItemsCount).toBeGreaterThan(0)

    // 12. Click "Passer la commande" button
    console.log('🧪 Test: Clicking checkout button')
    await page.click('button:has-text("Passer la commande")')

    // 13. Wait for checkout page
    await page.waitForURL('**/checkout', { timeout: 10000 })
    console.log('🧪 Test: On checkout page')

    // 14. Fill in checkout form
    console.log('🧪 Test: Filling checkout form')

    // Customer info
    await page.fill('input[type="text"]', 'Test User 4')
    await page.fill('input[type="tel"]', '0555123456')

    // Delivery address
    await page.selectOption('select', '16 - Alger')
    await page.fill('input[type="text"]:near(:text("Commune"))', 'Bab Ezzouar')
    await page.fill('textarea', 'Test Address, Rue de la Liberté, Building 5, Apartment 12')

    console.log('🧪 Test: Checkout form filled')

    // 15. Verify order summary is visible
    const orderSummary = await page.locator('text=Résumé de la commande').isVisible()
    expect(orderSummary).toBeTruthy()
    console.log('🧪 Test: Order summary visible')

    // 16. Submit order
    console.log('🧪 Test: Submitting order')
    await page.click('button:has-text("Confirmer la commande")')

    // 17. Wait for order confirmation page
    console.log('🧪 Test: Waiting for order confirmation')
    await page.waitForURL('**/orders/**', { timeout: 15000 })
    console.log('🧪 Test: Order placed successfully!')

    // 18. Verify we're on order details page
    const orderNumber = await page.locator('text=/ORD-/').textContent()
    console.log(`🧪 Test: Order number: ${orderNumber}`)
    expect(orderNumber).toContain('ORD-')

    // 19. Verify order status
    const orderStatus = await page.locator('text=En attente').isVisible()
    expect(orderStatus).toBeTruthy()
    console.log('🧪 Test: Order status confirmed as "En attente"')

    console.log('✅ Test: Complete order flow test PASSED!')
  })

  test('User cannot checkout with empty cart', async ({ page }) => {
    console.log('🧪 Test: Testing empty cart checkout prevention')

    // Login first
    await page.goto('http://localhost:3001/stores/ahmed-grocery/auth/signin')
    await page.fill('input[name="email"]', 'user4@email.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('**/stores/ahmed-grocery')

    // Try to access checkout directly with empty cart
    await page.goto('http://localhost:3001/stores/ahmed-grocery/checkout')

    // Should redirect back to store homepage
    await page.waitForURL('**/stores/ahmed-grocery', { timeout: 5000 })
    console.log('✅ Test: Empty cart correctly redirects to homepage')
  })

  test('Login form shows error for invalid credentials', async ({ page }) => {
    console.log('🧪 Test: Testing invalid login credentials')

    await page.goto('http://localhost:3001/stores/ahmed-grocery/auth/signin')

    await page.fill('input[name="email"]', 'wrong@email.com')
    await page.fill('input[name="password"]', 'wrongpassword')
    await page.click('button[type="submit"]')

    // Wait for error message
    await page.waitForSelector('text=Erreur de connexion', { timeout: 5000 })
    const errorVisible = await page.locator('text=Erreur de connexion').isVisible()
    expect(errorVisible).toBeTruthy()

    console.log('✅ Test: Invalid credentials show error message')
  })
})
