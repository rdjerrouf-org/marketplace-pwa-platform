/**
 * Cart Synchronization Utility
 *
 * Syncs the client-side Zustand cart (localStorage) with the server-side database cart.
 * This ensures that items added to cart while unauthenticated are persisted to the database
 * when the user logs in or proceeds to checkout.
 */

import { addToCart } from '@/app/actions/cart'

export interface CartItem {
  id: string
  product: {
    id: string
    name: string
    price: number
    [key: string]: any
  }
  variant?: {
    id: string
    name: string
    price: number
    [key: string]: any
  }
  quantity: number
  tenantId: string
  addedAt: Date
}

/**
 * Syncs all items from the client-side cart to the database
 * @param items - Array of cart items from Zustand store
 * @returns Object with success status and any errors
 */
export async function syncCartToDatabase(items: CartItem[], tenantId: string) {
  console.log('🔄 Cart Sync: Starting sync to database', {
    itemCount: items.length,
    tenantId
  })

  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[]
  }

  // Filter items for the current tenant
  const tenantItems = items.filter(item => item.tenantId === tenantId)

  console.log('🔄 Cart Sync: Filtered items for tenant', {
    originalCount: items.length,
    tenantCount: tenantItems.length
  })

  // Sync each item
  for (const item of tenantItems) {
    try {
      const result = await addToCart({
        product_id: item.product.id,
        tenant_id: item.tenantId,
        quantity: item.quantity,
        variant_id: item.variant?.id,
      })

      if (result.success) {
        results.success++
        console.log(`✅ Cart Sync: Synced item ${item.product.name}`)
      } else {
        results.failed++
        results.errors.push(`${item.product.name}: ${result.error}`)
        console.error(`❌ Cart Sync: Failed to sync ${item.product.name}:`, result.error)
      }
    } catch (error) {
      results.failed++
      const errorMessage = error instanceof Error ? error.message : String(error)
      results.errors.push(`${item.product.name}: ${errorMessage}`)
      console.error(`❌ Cart Sync: Exception syncing ${item.product.name}:`, error)
    }
  }

  console.log('🔄 Cart Sync: Sync complete', {
    success: results.success,
    failed: results.failed,
    totalProcessed: tenantItems.length
  })

  return results
}

/**
 * Clears the client-side cart after successful sync
 * This should be called from a client component
 */
export function clearClientCart(clearFunction: () => void) {
  console.log('🧹 Cart Sync: Clearing client-side cart')
  clearFunction()
}
