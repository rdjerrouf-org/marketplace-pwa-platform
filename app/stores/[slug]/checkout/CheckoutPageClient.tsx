'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckoutForm } from '@/components/shop/CheckoutForm'
import { CartSyncHandler } from '@/components/shop/CartSyncHandler'

interface CheckoutPageClientProps {
  tenant: any
  cartItems: any[]
  userProfile: any
  locale: 'fr' | 'ar'
}

export function CheckoutPageClient({ tenant, cartItems, userProfile, locale }: CheckoutPageClientProps) {
  const router = useRouter()
  const [syncComplete, setSyncComplete] = useState(false)
  const isRTL = locale === 'ar'

  const handleSyncComplete = () => {
    console.log('✅ CheckoutPageClient: Cart sync complete, refreshing page data...')
    setSyncComplete(true)
    // Refresh the page to get updated cart items from database
    router.refresh()
  }

  return (
    <>
      {/* Sync cart to database on page load */}
      <CartSyncHandler tenantId={tenant.id} onSyncComplete={handleSyncComplete} />

      <div className={`min-h-screen bg-gray-50 py-8 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto lg:max-w-none">
            <h1 className="text-3xl font-bold text-gray-900 mb-8">
              {locale === 'ar' ? 'إتمام الطلب' : 'Finaliser la commande'}
            </h1>

            <CheckoutForm
              tenant={tenant}
              cartItems={cartItems}
              userProfile={userProfile}
              locale={locale}
            />
          </div>
        </div>
      </div>
    </>
  )
}
