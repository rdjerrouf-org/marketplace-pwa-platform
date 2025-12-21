import { test, expect } from '@playwright/test'

test.describe('Store Page Visual Test', () => {
  test('should display store page correctly', async ({ page }) => {
    // Navigate to the store page
    await page.goto('http://localhost:3000/stores/ahmed-grocery')

    // Wait for the page to load
    await page.waitForLoadState('networkidle')

    // Wait for images to load
    await page.waitForTimeout(2000)

    // Take a screenshot
    await page.screenshot({
      path: '/tmp/ahmed-grocery-store.png',
      fullPage: true
    })

    // Verify hero section is visible
    await expect(page.locator('h1')).toContainText('Ahmed')

    // Verify categories are visible
    await expect(page.locator('text=Catégories')).toBeVisible()

    // Verify product grid exists
    const productGrid = page.locator('[data-testid="product-grid"]')
    await expect(productGrid).toBeVisible()

    // Check product cards are properly sized
    const productCards = page.locator('[data-testid="product-grid"] > div')
    const count = await productCards.count()
    console.log(`Found ${count} product cards`)

    // Check first product image is properly sized
    if (count > 0) {
      const firstCard = productCards.first()
      const imageContainer = firstCard.locator('.h-48')

      // Get the bounding box
      const box = await imageContainer.boundingBox()
      console.log('Image container dimensions:', box)

      // Verify height is 192px (h-48 = 12rem = 192px)
      if (box) {
        expect(box.height).toBe(192)
      }
    }
  })

  test('should display product images correctly', async ({ page }) => {
    await page.goto('http://localhost:3000/stores/ahmed-grocery')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    // Find all product images
    const images = page.locator('img[alt*="Lait"]').first()

    if (await images.count() > 0) {
      const imgBox = await images.boundingBox()
      console.log('Product image dimensions:', imgBox)

      // Take screenshot of just the product section
      await page.locator('[data-testid="product-grid"]').screenshot({
        path: '/tmp/product-grid.png'
      })
    }
  })
})
