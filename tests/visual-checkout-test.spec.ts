import { test, expect } from '@playwright/test'

test.describe('Visual Checkout UI Test', () => {
  test('should display checkout page with cart items from localStorage', async ({ page }) => {
    // Navigate to store first
    await page.goto('http://localhost:3000/stores/ahmed-grocery')
    await page.waitForLoadState('networkidle')

    // Add cart items via localStorage (simulating existing cart)
    await page.evaluate(({ tenantId }) => {
      const cartItems = [
        {
          id: 'product-1',
          productId: 'test-product-id',
          name: 'Test Product',
          name_ar: 'منتج تجريبي',
          name_fr: 'Produit test',
          price: 500,
          quantity: 2,
          image_url: null,
          variantId: null,
          tenantId: tenantId
        }
      ]
      localStorage.setItem(`cart_${tenantId}`, JSON.stringify(cartItems))
    }, { tenantId: 'ea3b9f03-62c7-4f16-9b5f-4dceae54cacf' })

    // Navigate to checkout page
    await page.goto('http://localhost:3000/stores/ahmed-grocery/checkout')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    // Take screenshot of checkout page
    await page.screenshot({
      path: 'test-output/checkout-page-full.png',
      fullPage: true
    })

    // Check if we're on checkout or redirected to login
    const currentUrl = page.url()
    console.log('Current URL:', currentUrl)

    if (currentUrl.includes('/auth/signin')) {
      console.log('⚠️  Redirected to login page - checkout requires authentication')
      await page.screenshot({
        path: 'test-output/checkout-requires-auth.png',
        fullPage: true
      })
    } else {
      console.log('✅ On checkout page')

      // Look for payment method selector
      const paymentSection = page.locator('text=/payment|paiement|الدفع/i')
      const hasPavementSection = await paymentSection.count() > 0

      if (hasPavementSection) {
        console.log('✅ Payment section found')
      }

      // Look for form fields
      const inputFields = await page.locator('input, textarea, select').count()
      console.log(`Found ${inputFields} form fields`)

      // Scroll to payment section if exists
      if (hasPavementSection) {
        await paymentSection.first().scrollIntoViewIfNeeded()
        await page.waitForTimeout(500)
        await page.screenshot({
          path: 'test-output/checkout-payment-section.png'
        })
      }
    }
  })

  test('should capture store homepage with products', async ({ page }) => {
    await page.goto('http://localhost:3000/stores/ahmed-grocery')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    // Take screenshot of homepage
    await page.screenshot({
      path: 'test-output/store-homepage.png',
      fullPage: true
    })

    // Count products
    const products = await page.locator('[class*="product"], [class*="card"]').count()
    console.log(`Found ${products} product elements on homepage`)
  })

  test('should test adding to cart and viewing cart', async ({ page }) => {
    await page.goto('http://localhost:3000/stores/ahmed-grocery?locale=fr')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    // Take initial screenshot
    await page.screenshot({
      path: 'test-output/before-add-to-cart.png',
      fullPage: true
    })

    // Try to find and click add to cart button
    const addButtons = page.locator('button').filter({ hasText: /ajouter|add|أضف/i })
    const buttonCount = await addButtons.count()

    console.log(`Found ${buttonCount} add to cart buttons`)

    if (buttonCount > 0) {
      // Click first add button
      await addButtons.first().click()
      await page.waitForTimeout(1000)

      // Take screenshot after adding
      await page.screenshot({
        path: 'test-output/after-add-to-cart.png',
        fullPage: true
      })

      // Try to open cart
      const cartButton = page.locator('[aria-label*="cart"], [aria-label*="panier"], button').filter({ hasText: /cart|panier|سلة/i }).first()

      if (await cartButton.isVisible({ timeout: 3000 })) {
        await cartButton.click()
        await page.waitForTimeout(500)

        await page.screenshot({
          path: 'test-output/cart-sidebar-open.png',
          fullPage: true
        })
      }
    }
  })
})
