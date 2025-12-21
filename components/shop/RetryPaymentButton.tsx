'use client'

/**
 * Retry Payment Button Component
 * Allows customers to retry payment for failed transactions
 */

import { useState } from 'react'
import { createCheckoutSession } from '@/app/actions/payments'
import { CreditCard, Loader2 } from 'lucide-react'

interface RetryPaymentButtonProps {
  orderId: string
  locale?: 'ar' | 'fr'
}

export function RetryPaymentButton({ orderId, locale = 'fr' }: RetryPaymentButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleRetryPayment = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await createCheckoutSession(orderId)

      if (result.success && result.checkout_url) {
        // Redirect to Chargily payment page
        window.location.href = result.checkout_url
      } else {
        setError(result.error || (locale === 'ar' ? 'فشل في إنشاء جلسة الدفع' : 'Échec de la création de la session de paiement'))
      }
    } catch (err) {
      setError(locale === 'ar' ? 'حدث خطأ غير متوقع' : 'Une erreur inattendue est survenue')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mt-4">
      <button
        onClick={handleRetryPayment}
        disabled={isLoading}
        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            {locale === 'ar' ? 'جاري المعالجة...' : 'Traitement...'}
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5" />
            {locale === 'ar' ? 'إعادة محاولة الدفع' : 'Réessayer le paiement'}
          </>
        )}
      </button>

      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}
    </div>
  )
}
