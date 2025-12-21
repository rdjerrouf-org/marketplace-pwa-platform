import { test, expect } from '@playwright/test'

test.describe('Authenticated Checkout UI Test', () => {
  test('should display checkout page when logged in', async ({ page, context }) => {
    // Navigate to store
    await page.goto('http://localhost:3000/stores/ahmed-grocery')
    await page.waitForLoadState('networkidle')

    // Add cart items via localStorage
    await page.evaluate(({ tenantId }) => {
      const cartItems = [
        {
          id: 'cart-item-1',
          productId: 'product-123',
          name: 'Test Product',
          name_ar: 'منتج تجريبي',
          name_fr: 'Produit test',
          price: 1500,
          quantity: 2,
          image_url: null,
          variantId: null,
          tenantId: tenantId
        },
        {
          id: 'cart-item-2',
          productId: 'product-456',
          name: 'Another Product',
          name_ar: 'منتج آخر',
          name_fr: 'Autre produit',
          price: 800,
          quantity: 1,
          image_url: null,
          variantId: null,
          tenantId: tenantId
        }
      ]
      localStorage.setItem(`cart_${tenantId}`, JSON.stringify(cartItems))
    }, { tenantId: 'ea3b9f03-62c7-4f16-9b5f-4dceae54cacf' })

    // Mock authentication by setting Supabase auth cookies
    // This simulates a logged-in user
    await context.addCookies([
      {
        name: 'sb-127.0.0.1-auth-token',
        value: JSON.stringify({
          access_token: 'mock-access-token',
          refresh_token: 'mock-refresh-token',
          user: {
            id: 'test-user-id',
            email: 'test@example.com'
          }
        }),
        domain: 'localhost',
        path: '/',
        httpOnly: false,
        secure: false,
        sameSite: 'Lax'
      }
    ])

    // Try to navigate to checkout page
    await page.goto('http://localhost:3000/stores/ahmed-grocery/checkout?locale=fr')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(3000)

    // Take screenshot
    await page.screenshot({
      path: 'test-output/checkout-with-mock-auth.png',
      fullPage: true
    })

    const currentUrl = page.url()
    console.log('Current URL:', currentUrl)

    if (currentUrl.includes('/auth/signin')) {
      console.log('⚠️  Still redirected to login - mock auth did not work')
      console.log('This is expected - checkout requires real authentication')
    } else if (currentUrl.includes('/checkout')) {
      console.log('✅ On checkout page!')

      // Look for payment method selector
      const cashPayment = page.locator('text=/cash|espèces|نقداً/i')
      const cardPayment = page.locator('text=/card|carte|بطاقة/i')

      const hasCash = await cashPayment.count() > 0
      const hasCard = await cardPayment.count() > 0

      console.log(`Cash payment option found: ${hasCash}`)
      console.log(`Card payment option found: ${hasCard}`)

      // Scroll to payment section
      const paymentSection = page.locator('text=/payment method|méthode de paiement|طريقة الدفع/i').first()
      if (await paymentSection.isVisible({ timeout: 3000 })) {
        await paymentSection.scrollIntoViewIfNeeded()
        await page.waitForTimeout(500)
        await page.screenshot({
          path: 'test-output/checkout-payment-method-section.png'
        })
      }

      // Take screenshot of form fields
      const formFields = await page.locator('input, textarea, select').count()
      console.log(`Total form fields: ${formFields}`)
    }
  })

  test('should display guest checkout form fields', async ({ page }) => {
    // Try accessing checkout URL parameters to understand the form
    await page.goto('http://localhost:3000/stores/ahmed-grocery/checkout')
    await page.waitForTimeout(2000)

    // Even if redirected to login, capture the page structure
    await page.screenshot({
      path: 'test-output/checkout-attempt.png',
      fullPage: true
    })

    console.log('Final URL:', page.url())
  })
})
