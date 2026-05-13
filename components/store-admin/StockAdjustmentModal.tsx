/**
 * Stock Adjustment Modal Component
 *
 * Allows store admins to adjust product stock quantities with:
 * - Transaction type selection (adjustment, purchase, damage, expiry, etc.)
 * - Quantity change input
 * - Reason and notes
 * - Real-time stock calculation preview
 */

'use client'

import { useState, useTransition } from 'react'
import { X, Package, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react'
import { adjustProductStock } from '@/app/actions/inventory'

interface Product {
  id: string
  name: string
  name_ar: string | null
  name_fr: string | null
  stock_quantity: number
  unit: string
}

interface StockAdjustmentModalProps {
  product: Product
  tenantSlug: string
  locale?: 'fr' | 'ar'
  onClose: () => void
}

export function StockAdjustmentModal({
  product,
  tenantSlug,
  locale = 'ar',
  onClose
}: StockAdjustmentModalProps) {
  const [transactionType, setTransactionType] = useState<string>('adjustment')
  const [quantityChange, setQuantityChange] = useState<string>('0')
  const [reason, setReason] = useState<string>('')
  const [notes, setNotes] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const isRTL = locale === 'ar'

  const productName = locale === 'ar'
    ? (product.name_ar || product.name)
    : (product.name_fr || product.name)

  const t = {
    title: locale === 'ar' ? 'تعديل المخزون' : 'Ajuster le stock',
    product: locale === 'ar' ? 'المنتج' : 'Produit',
    currentStock: locale === 'ar' ? 'المخزون الحالي' : 'Stock actuel',
    transactionType: locale === 'ar' ? 'نوع العملية' : 'Type de transaction',
    quantityChange: locale === 'ar' ? 'التغيير في الكمية' : 'Changement de quantité',
    quantityChangePlaceholder: locale === 'ar' ? 'أدخل الكمية (+ للزيادة، - للنقصان)' : 'Entrez la quantité (+ pour augmenter, - pour diminuer)',
    reason: locale === 'ar' ? 'السبب' : 'Raison',
    reasonPlaceholder: locale === 'ar' ? 'اختر سببًا أو اكتب سببًا مخصصًا' : 'Choisissez une raison ou tapez une raison personnalisée',
    notes: locale === 'ar' ? 'ملاحظات' : 'Notes',
    notesPlaceholder: locale === 'ar' ? 'ملاحظات إضافية (اختياري)' : 'Notes supplémentaires (facultatif)',
    newStock: locale === 'ar' ? 'المخزون الجديد' : 'Nouveau stock',
    save: locale === 'ar' ? 'حفظ' : 'Enregistrer',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    saving: locale === 'ar' ? 'جاري الحفظ...' : 'Enregistrement...',

    // Transaction types
    adjustment: locale === 'ar' ? 'تعديل' : 'Ajustement',
    purchase: locale === 'ar' ? 'شراء' : 'Achat',
    return: locale === 'ar' ? 'إرجاع' : 'Retour',
    damage: locale === 'ar' ? 'تلف' : 'Dommage',
    expiry: locale === 'ar' ? 'انتهاء صلاحية' : 'Expiration',
    restock: locale === 'ar' ? 'إعادة تخزين' : 'Réapprovisionnement',

    // Reasons
    manualAdjustment: locale === 'ar' ? 'تعديل يدوي' : 'Ajustement manuel',
    inventoryCount: locale === 'ar' ? 'جرد مخزون' : 'Comptage d\'inventaire',
    supplierDelivery: locale === 'ar' ? 'تسليم من المورد' : 'Livraison fournisseur',
    damagedGoods: locale === 'ar' ? 'بضائع تالفة' : 'Marchandises endommagées',
    expiredGoods: locale === 'ar' ? 'بضائع منتهية الصلاحية' : 'Marchandises expirées',
    customerReturn: locale === 'ar' ? 'إرجاع من عميل' : 'Retour client',

    // Warnings
    warningNegative: locale === 'ar' ? 'تحذير: سيؤدي هذا إلى مخزون سالب' : 'Attention : cela entraînera un stock négatif',
    errorInvalidQuantity: locale === 'ar' ? 'الرجاء إدخال كمية صالحة' : 'Veuillez entrer une quantité valide',
    errorNoChange: locale === 'ar' ? 'الرجاء إدخال تغيير في الكمية' : 'Veuillez entrer un changement de quantité'
  }

  const transactionTypes = [
    { value: 'adjustment', label: t.adjustment },
    { value: 'purchase', label: t.purchase },
    { value: 'restock', label: t.restock },
    { value: 'return', label: t.return },
    { value: 'damage', label: t.damage },
    { value: 'expiry', label: t.expiry }
  ]

  const reasonOptions = [
    { value: 'manual', label: t.manualAdjustment },
    { value: 'count', label: t.inventoryCount },
    { value: 'delivery', label: t.supplierDelivery },
    { value: 'damaged', label: t.damagedGoods },
    { value: 'expired', label: t.expiredGoods },
    { value: 'return', label: t.customerReturn }
  ]

  const calculateNewStock = (): number => {
    const change = parseInt(quantityChange) || 0
    return product.stock_quantity + change
  }

  const newStock = calculateNewStock()
  const change = parseInt(quantityChange) || 0

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const change = parseInt(quantityChange)

    if (isNaN(change)) {
      setError(t.errorInvalidQuantity)
      return
    }

    if (change === 0) {
      setError(t.errorNoChange)
      return
    }

    startTransition(async () => {
      try {
        // Cast transactionType to the expected enum before passing to the action
        type TransactionType = 'purchase' | 'sale' | 'return' | 'adjustment' | 'damage' | 'expiry' | 'transfer' | 'restock'
        const result = await adjustProductStock({
          product_id: product.id,
          quantity_change: change,
          transaction_type: transactionType as TransactionType,
          reason: reason || t.manualAdjustment,
          notes: notes || null,
          tenant_slug: tenantSlug
        } as { product_id: string; quantity_change: number; transaction_type: TransactionType; reason: string; notes: string | null; tenant_slug: string })

        if (!result.success) {
          setError(result.error || 'Failed to adjust stock')
        } else {
          onClose()
          // Refresh the page to show updated inventory
          window.location.reload()
        }
      } catch (err) {
        console.error('Error adjusting stock:', err)
        setError(locale === 'ar'
          ? 'فشل تعديل المخزون'
          : 'Échec de l\'ajustement du stock'
        )
      }
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Package className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">{t.title}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
            disabled={isPending}
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Product Info */}
          <div className={`bg-gray-50 rounded-lg p-4 ${isRTL ? 'text-right' : 'text-left'}`}>
            <p className="text-sm text-gray-600 mb-1">{t.product}</p>
            <p className="text-lg font-semibold text-gray-900">{productName}</p>
            <p className="text-sm text-gray-600 mt-2">
              {t.currentStock}: <span className="font-semibold text-blue-600">{product.stock_quantity} {product.unit}</span>
            </p>
          </div>

          {/* Transaction Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t.transactionType}
            </label>
            <select
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
              disabled={isPending}
            >
              {transactionTypes.map(type => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>

          {/* Quantity Change */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t.quantityChange} <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={quantityChange}
              onChange={(e) => setQuantityChange(e.target.value)}
              placeholder={t.quantityChangePlaceholder}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
              disabled={isPending}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              {locale === 'ar'
                ? 'استخدم + للزيادة (مثال: +10) أو - للنقصان (مثال: -5)'
                : 'Utilisez + pour augmenter (ex: +10) ou - pour diminuer (ex: -5)'}
            </p>
          </div>

          {/* New Stock Preview */}
          {change !== 0 && (
            <div className={`bg-blue-50 border border-blue-200 rounded-lg p-4 ${isRTL ? 'text-right' : 'text-left'}`}>
              <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                <span className="text-sm text-gray-700">{t.newStock}:</span>
                <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  {change > 0 ? (
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  ) : (
                    <TrendingDown className="w-5 h-5 text-red-600" />
                  )}
                  <span className={`text-xl font-bold ${newStock < 0 ? 'text-red-600' : change > 0 ? 'text-green-600' : 'text-gray-900'}`}>
                    {newStock} {product.unit}
                  </span>
                </div>
              </div>
              {newStock < 0 && (
                <div className={`flex items-center gap-2 mt-2 text-red-600 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-xs">{t.warningNegative}</span>
                </div>
              )}
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t.reason}
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
              disabled={isPending}
            >
              <option value="">{t.reasonPlaceholder}</option>
              {reasonOptions.map(opt => (
                <option key={opt.value} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t.notes}
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.notesPlaceholder}
              rows={3}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
              disabled={isPending}
              dir={isRTL ? 'rtl' : 'ltr'}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className={`bg-red-50 border border-red-200 rounded-lg p-3 ${isRTL ? 'text-right' : 'text-left'}`}>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className={`flex gap-3 pt-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <button
              type="submit"
              disabled={isPending || change === 0}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isPending ? t.saving : t.save}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
