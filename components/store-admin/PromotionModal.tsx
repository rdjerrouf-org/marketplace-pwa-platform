'use client'

import { useState, useEffect } from 'react'
import { X, Loader2 } from 'lucide-react'
import {
  createPromotion,
  updatePromotion,
  type Promotion,
  type PromotionInput,
  type PromotionType
} from '@/app/actions/promotions'

/**
 * Promotion Modal Props
 */
interface PromotionModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  tenantId: string
  promotion?: Promotion | null  // null = create mode, Promotion = edit mode
  locale?: string
}

/**
 * Promotion Modal Component
 *
 * Modal for creating or editing promotions.
 *
 * **Features**:
 * - Create new promotion
 * - Edit existing promotion
 * - All promotion types (percentage, fixed, buy_x_get_y, free_shipping)
 * - Date/time scheduling
 * - Usage limits
 * - Form validation
 * - Multi-language support (AR/FR)
 * - RTL layout support
 *
 * @example
 * <PromotionModal
 *   isOpen={modalOpen}
 *   onClose={() => setModalOpen(false)}
 *   onSuccess={refreshPromotions}
 *   tenantId="tenant-123"
 *   promotion={selectedPromotion}
 *   locale="ar"
 * />
 */
export default function PromotionModal({
  isOpen,
  onClose,
  onSuccess,
  tenantId,
  promotion = null,
  locale = 'ar'
}: PromotionModalProps) {
  const isRTL = locale === 'ar'
  const isEditMode = !!promotion

  // Form state
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState<PromotionType>('percentage')
  const [discountValue, setDiscountValue] = useState('')
  const [minPurchaseAmount, setMinPurchaseAmount] = useState('')
  const [minQuantity, setMinQuantity] = useState('')
  const [maxUses, setMaxUses] = useState('')
  const [maxUsesPerCustomer, setMaxUsesPerCustomer] = useState('1')
  const [startsAt, setStartsAt] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [isFeatured, setIsFeatured] = useState(false)

  // UI state
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Labels
  const labels = {
    createTitle: locale === 'ar' ? 'إضافة عرض جديد' : 'Ajouter une Nouvelle Promotion',
    editTitle: locale === 'ar' ? 'تعديل العرض' : 'Modifier la Promotion',
    code: locale === 'ar' ? 'كود الخصم' : 'Code de Promotion',
    codePlaceholder: locale === 'ar' ? 'مثال: SUMMER20' : 'Ex: SUMMER20',
    name: locale === 'ar' ? 'اسم العرض' : 'Nom de la Promotion',
    namePlaceholder: locale === 'ar' ? 'عرض الصيف 20%' : 'Promotion d\'Été 20%',
    description: locale === 'ar' ? 'الوصف' : 'Description',
    descriptionPlaceholder: locale === 'ar' ? 'وصف العرض...' : 'Description de la promotion...',
    type: locale === 'ar' ? 'نوع الخصم' : 'Type de Réduction',
    percentage: locale === 'ar' ? 'نسبة مئوية' : 'Pourcentage',
    fixed: locale === 'ar' ? 'مبلغ ثابت' : 'Montant Fixe',
    buyXGetY: locale === 'ar' ? 'اشتري X واحصل على Y' : 'Achetez X Obtenez Y',
    freeShipping: locale === 'ar' ? 'توصيل مجاني' : 'Livraison Gratuite',
    discountValue: locale === 'ar' ? 'قيمة الخصم' : 'Valeur de la Réduction',
    percentageValue: locale === 'ar' ? 'النسبة المئوية (%)' : 'Pourcentage (%)',
    fixedValue: locale === 'ar' ? 'المبلغ (دج)' : 'Montant (DZD)',
    minPurchase: locale === 'ar' ? 'الحد الأدنى للشراء (دج)' : 'Achat Minimum (DZD)',
    minQuantity: locale === 'ar' ? 'الحد الأدنى للكمية' : 'Quantité Minimum',
    maxUses: locale === 'ar' ? 'الحد الأقصى للاستخدام' : 'Utilisations Maximales',
    maxUsesPlaceholder: locale === 'ar' ? 'اتركه فارغاً لعدد غير محدود' : 'Laissez vide pour illimité',
    maxUsesPerCustomer: locale === 'ar' ? 'الحد الأقصى للاستخدام لكل عميل' : 'Utilisations par Client',
    startDate: locale === 'ar' ? 'تاريخ البدء' : 'Date de Début',
    endDate: locale === 'ar' ? 'تاريخ الانتهاء' : 'Date de Fin',
    endDatePlaceholder: locale === 'ar' ? 'اختياري' : 'Optionnel',
    isActive: locale === 'ar' ? 'تفعيل العرض' : 'Activer la Promotion',
    isFeatured: locale === 'ar' ? 'عرض مميز (يظهر في الصفحة الرئيسية)' : 'Promotion en Vedette (affichée sur la page d\'accueil)',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    create: locale === 'ar' ? 'إنشاء العرض' : 'Créer la Promotion',
    update: locale === 'ar' ? 'تحديث العرض' : 'Mettre à Jour',
    creating: locale === 'ar' ? 'جاري الإنشاء...' : 'Création...',
    updating: locale === 'ar' ? 'جاري التحديث...' : 'Mise à Jour...'
  }

  // Initialize form with promotion data in edit mode
  useEffect(() => {
    if (promotion) {
      setCode(promotion.code)
      setName(promotion.name)
      setDescription(promotion.description || '')
      setType(promotion.type)
      setDiscountValue(promotion.discount_value.toString())
      setMinPurchaseAmount(promotion.min_purchase_amount.toString())
      setMinQuantity(promotion.min_quantity.toString())
      setMaxUses(promotion.max_uses?.toString() || '')
      setMaxUsesPerCustomer(promotion.max_uses_per_customer.toString())
      setStartsAt(promotion.starts_at.slice(0, 16)) // Format for datetime-local input
      setEndsAt(promotion.ends_at ? promotion.ends_at.slice(0, 16) : '')
      setIsActive(promotion.is_active)
      setIsFeatured(promotion.is_featured)
    } else {
      // Reset form for create mode
      setCode('')
      setName('')
      setDescription('')
      setType('percentage')
      setDiscountValue('')
      setMinPurchaseAmount('0')
      setMinQuantity('0')
      setMaxUses('')
      setMaxUsesPerCustomer('1')
      setStartsAt('')
      setEndsAt('')
      setIsActive(true)
      setIsFeatured(false)
    }
    setError(null)
  }, [promotion, isOpen])

  /**
   * Handle Submit
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    try {
      // Validation
      if (!code.trim() || !name.trim() || !discountValue || !startsAt) {
        throw new Error('Please fill in all required fields')
      }

      if (type === 'percentage' && (parseInt(discountValue) <= 0 || parseInt(discountValue) > 100)) {
        throw new Error('Percentage must be between 1 and 100')
      }

      if (type === 'fixed' && parseInt(discountValue) <= 0) {
        throw new Error('Fixed amount must be greater than 0')
      }

      // Build input
      const input: PromotionInput = {
        code: code.trim(),
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        discount_value: parseInt(discountValue),
        min_purchase_amount: parseInt(minPurchaseAmount) || 0,
        min_quantity: parseInt(minQuantity) || 0,
        max_uses: maxUses ? parseInt(maxUses) : null,
        max_uses_per_customer: parseInt(maxUsesPerCustomer) || 1,
        starts_at: startsAt,
        ends_at: endsAt || null,
        is_active: isActive,
        is_featured: isFeatured
      }

      let result
      if (isEditMode && promotion) {
        result = await updatePromotion(promotion.id, tenantId, input)
      } else {
        result = await createPromotion(tenantId, input)
      }

      if (result.error) {
        throw new Error(result.error)
      }

      onSuccess()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save promotion')
    } finally {
      setSubmitting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />

      {/* Modal */}
      <div className="flex items-center justify-center min-h-screen p-4">
        <div
          className={`relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto ${
            isRTL ? 'text-right' : 'text-left'
          }`}
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">
              {isEditMode ? labels.editTitle : labels.createTitle}
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded transition-colors"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
                {error}
              </div>
            )}

            {/* Code */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.code} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder={labels.codePlaceholder}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.name} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={labels.namePlaceholder}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.description}
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={labels.descriptionPlaceholder}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Promotion Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.type} <span className="text-red-600">*</span>
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PromotionType)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="percentage">{labels.percentage}</option>
                <option value="fixed">{labels.fixed}</option>
                <option value="buy_x_get_y">{labels.buyXGetY}</option>
                <option value="free_shipping">{labels.freeShipping}</option>
              </select>
            </div>

            {/* Discount Value */}
            {type !== 'free_shipping' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {type === 'percentage' ? labels.percentageValue : labels.fixedValue}{' '}
                  <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  min={1}
                  max={type === 'percentage' ? 100 : undefined}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
            )}

            {/* Requirements Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Min Purchase Amount */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {labels.minPurchase}
                </label>
                <input
                  type="number"
                  value={minPurchaseAmount}
                  onChange={(e) => setMinPurchaseAmount(e.target.value)}
                  min={0}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Min Quantity */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {labels.minQuantity}
                </label>
                <input
                  type="number"
                  value={minQuantity}
                  onChange={(e) => setMinQuantity(e.target.value)}
                  min={0}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Usage Limits Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Max Total Uses */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {labels.maxUses}
                </label>
                <input
                  type="number"
                  value={maxUses}
                  onChange={(e) => setMaxUses(e.target.value)}
                  min={1}
                  placeholder={labels.maxUsesPlaceholder}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Max Uses Per Customer */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {labels.maxUsesPerCustomer}
                </label>
                <input
                  type="number"
                  value={maxUsesPerCustomer}
                  onChange={(e) => setMaxUsesPerCustomer(e.target.value)}
                  min={1}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Date Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Start Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {labels.startDate} <span className="text-red-600">*</span>
                </label>
                <input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              {/* End Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {labels.endDate}
                </label>
                <input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                  placeholder={labels.endDatePlaceholder}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Status Toggles */}
            <div className="space-y-3">
              {/* Is Active */}
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">{labels.isActive}</span>
              </label>

              {/* Is Featured */}
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">{labels.isFeatured}</span>
              </label>
            </div>

            {/* Form Actions */}
            <div className={`flex gap-3 pt-4 border-t ${isRTL ? 'flex-row-reverse' : ''}`}>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                disabled={submitting}
              >
                {labels.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-5 h-5 animate-spin" />}
                <span>
                  {submitting
                    ? (isEditMode ? labels.updating : labels.creating)
                    : (isEditMode ? labels.update : labels.create)}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
