'use client'

/**
 * Payment Method Selector Component
 * Allows customers to choose between cash on delivery and card payment
 */

import { CreditCard, Banknote } from 'lucide-react'

interface PaymentMethodSelectorProps {
  value: 'cash' | 'card'
  onChange: (value: 'cash' | 'card') => void
  locale?: 'ar' | 'fr'
  disabled?: boolean
  showCardOption?: boolean // Only show if store has Chargily configured
}

export function PaymentMethodSelector({
  value,
  onChange,
  locale = 'fr',
  disabled = false,
  showCardOption = true,
}: PaymentMethodSelectorProps) {
  const isArabic = locale === 'ar'

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-gray-700 mb-3">
        {isArabic ? 'طريقة الدفع' : 'Méthode de paiement'}
      </label>

      {/* Cash on Delivery */}
      <div
        onClick={() => !disabled && onChange('cash')}
        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
          value === 'cash'
            ? 'border-green-600 bg-green-50'
            : 'border-gray-200 hover:border-green-300'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <div className={`flex items-center gap-3 ${isArabic ? 'flex-row-reverse' : ''}`}>
          <div className="flex-shrink-0">
            <Banknote className="w-6 h-6 text-green-600" />
          </div>
          <div className={`flex-1 ${isArabic ? 'text-right' : ''}`}>
            <h3 className="font-semibold text-gray-900">
              {isArabic ? 'الدفع عند الاستلام' : 'Paiement à la livraison'}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {isArabic
                ? 'ادفع نقداً عند استلام طلبك'
                : 'Payez en espèces à la réception de votre commande'}
            </p>
          </div>
          <div className="flex-shrink-0">
            <div
              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                value === 'cash'
                  ? 'border-green-600 bg-green-600'
                  : 'border-gray-300'
              }`}
            >
              {value === 'cash' && (
                <div className="w-2 h-2 bg-white rounded-full"></div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Card Payment (Chargily) */}
      {showCardOption && (
        <div
          onClick={() => !disabled && onChange('card')}
          className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
            value === 'card'
              ? 'border-blue-600 bg-blue-50'
              : 'border-gray-200 hover:border-blue-300'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          <div className={`flex items-center gap-3 ${isArabic ? 'flex-row-reverse' : ''}`}>
            <div className="flex-shrink-0">
              <CreditCard className="w-6 h-6 text-blue-600" />
            </div>
            <div className={`flex-1 ${isArabic ? 'text-right' : ''}`}>
              <h3 className="font-semibold text-gray-900">
                {isArabic ? 'الدفع بالبطاقة' : 'Paiement par carte'}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {isArabic
                  ? 'EDAHABIA أو CIB - دفع آمن ومشفر'
                  : 'EDAHABIA ou CIB - Paiement sécurisé'}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs bg-white px-2 py-1 rounded border border-gray-200 font-medium">
                  EDAHABIA
                </span>
                <span className="text-xs bg-white px-2 py-1 rounded border border-gray-200 font-medium">
                  CIB
                </span>
                <span className="text-xs text-blue-600 font-medium">
                  Chargily Pay
                </span>
              </div>
            </div>
            <div className="flex-shrink-0">
              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  value === 'card'
                    ? 'border-blue-600 bg-blue-600'
                    : 'border-gray-300'
                }`}
              >
                {value === 'card' && (
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Info message for card payment */}
      {value === 'card' && showCardOption && (
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className={`text-sm text-blue-800 ${isArabic ? 'text-right' : ''}`}>
            {isArabic
              ? 'سيتم توجيهك إلى صفحة الدفع الآمنة بعد تأكيد الطلب'
              : 'Vous serez redirigé vers la page de paiement sécurisé après confirmation'}
          </p>
        </div>
      )}

      {/* No card option available message */}
      {!showCardOption && (
        <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <p className={`text-sm text-gray-600 ${isArabic ? 'text-right' : ''}`}>
            {isArabic
              ? 'الدفع الإلكتروني غير متاح حالياً. يُرجى اختيار الدفع عند الاستلام'
              : 'Le paiement en ligne n\'est pas disponible actuellement. Veuillez choisir le paiement à la livraison'}
          </p>
        </div>
      )}
    </div>
  )
}
