'use client'

import { useEffect, useState } from 'react'
import { useCartStore } from '@/lib/stores/cart'
import { syncCartToDatabase } from '@/lib/utils/cart-sync'

interface CartSyncHandlerProps {
  tenantId: string
  onSyncComplete?: () => void
}

/**
 * Client component that syncs the localStorage cart to the database
 * when the checkout page is visited.
 */
export function CartSyncHandler({ tenantId, onSyncComplete }: CartSyncHandlerProps) {
  const { items } = useCartStore()
  const [syncing, setSyncing] = useState(false)
  const [synced, setSynced] = useState(false)

  useEffect(() => {
    const syncCart = async () => {
      if (synced || syncing) return

      console.log('🔄 CartSyncHandler: Starting cart sync...')
      setSyncing(true)

      try {
        const results = await syncCartToDatabase(items, tenantId)

        console.log('✅ CartSyncHandler: Sync completed', results)

        if (results.success > 0) {
          console.log(`✅ CartSyncHandler: Successfully synced ${results.success} items`)
        }

        if (results.failed > 0) {
          console.warn(`⚠️ CartSyncHandler: Failed to sync ${results.failed} items:`, results.errors)
        }

        setSynced(true)
        onSyncComplete?.()
      } catch (error) {
        console.error('❌ CartSyncHandler: Sync failed:', error)
      } finally {
        setSyncing(false)
      }
    }

    syncCart()
  }, [items, tenantId, synced, syncing, onSyncComplete])

  // This component doesn't render anything
  return null
}
