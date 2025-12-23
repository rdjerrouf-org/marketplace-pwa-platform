/**
 * Delivery Zone Modal Component
 *
 * Allows store admins to create/edit delivery zones with:
 * - Zone name (multi-language)
 * - Wilaya selection (multi-select)
 * - Delivery fee
 * - Free delivery threshold
 * - Minimum order amount
 * - Estimated delivery days
 * - Active status
 */

'use client'

import { useState, useTransition } from 'react'
import { X, MapPin, Save } from 'lucide-react'
import { createDeliveryZone, updateDeliveryZone } from '@/app/actions/delivery-zones'
import { ALGERIA_WILAYAS } from '@/lib/constants/algeria'

interface DeliveryZone {
  id: string
  zone_name: string
  zone_name_ar: string | null
  zone_name_fr: string | null
  wilaya_codes: string[] | null
  delivery_fee: number
  free_delivery_threshold: number | null
  min_order_amount: number | null
  estimated_delivery_days: number
  is_active: boolean
  description: string | null
  description_ar: string | null
  description_fr: string | null
}

interface DeliveryZoneModalProps {
  zone: DeliveryZone | null
  tenantSlug: string
  tenantId: string
  currency: string
  locale?: 'fr' | 'ar'
  onClose: () => void
}

export function DeliveryZoneModal({
  zone,
  tenantSlug,
  tenantId,
  currency,
  locale = 'ar',
  onClose
}: DeliveryZoneModalProps) {
  const isEditing = !!zone
  const [zoneName, setZoneName] = useState(zone?.zone_name || '')
  const [zoneNameAr, setZoneNameAr] = useState(zone?.zone_name_ar || '')
  const [zoneNameFr, setZoneNameFr] = useState(zone?.zone_name_fr || '')
  const [selectedWilayas, setSelectedWilayas] = useState<string[]>(zone?.wilaya_codes || [])
  const [deliveryFee, setDeliveryFee] = useState(zone?.delivery_fee?.toString() || '200')
  const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState(zone?.free_delivery_threshold?.toString() || '')
  const [minOrderAmount, setMinOrderAmount] = useState(zone?.min_order_amount?.toString() || '')
  const [estimatedDays, setEstimatedDays] = useState(zone?.estimated_delivery_days?.toString() || '1')
  const [isActive, setIsActive] = useState(zone?.is_active ?? true)
  const [description, setDescription] = useState(zone?.description || '')
  const [descriptionAr, setDescriptionAr] = useState(zone?.description_ar || '')
  const [descriptionFr, setDescriptionFr] = useState(zone?.description_fr || '')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const isRTL = locale === 'ar'

  const t = {
    titleCreate: locale === 'ar' ? 'إضافة منطقة توصيل' : 'Ajouter une zone de livraison',
    titleEdit: locale === 'ar' ? 'تعديل منطقة التوصيل' : 'Modifier la zone de livraison',
    zoneName: locale === 'ar' ? 'اسم المنطقة' : 'Nom de la zone',
    zoneNamePlaceholder: locale === 'ar' ? 'مثال: الجزائر العاصمة' : 'Ex: Alger Centre',
    zoneNameAr: locale === 'ar' ? 'الاسم بالعربية' : 'Nom en arabe',
    zoneNameFr: locale === 'ar' ? 'الاسم بالفرنسية' : 'Nom en français',
    wilayas: locale === 'ar' ? 'الولايات المشمولة' : 'Wilayas couvertes',
    wilayasPlaceholder: locale === 'ar' ? 'اختر ولاية أو أكثر' : 'Sélectionnez une ou plusieurs wilayas',
    allWilayas: locale === 'ar' ? 'كل الولايات' : 'Toutes les wilayas',
    selectAll: locale === 'ar' ? 'تحديد الكل' : 'Tout sélectionner',
    clearAll: locale === 'ar' ? 'مسح الكل' : 'Tout effacer',
    deliveryFee: locale === 'ar' ? 'رسوم التوصيل' : 'Frais de livraison',
    deliveryFeePlaceholder: locale === 'ar' ? 'مثال: 200' : 'Ex: 200',
    freeDeliveryThreshold: locale === 'ar' ? 'توصيل مجاني من' : 'Livraison gratuite à partir de',
    freeDeliveryPlaceholder: locale === 'ar' ? 'مثال: 5000 (اختياري)' : 'Ex: 5000 (facultatif)',
    minOrderAmount: locale === 'ar' ? 'الحد الأدنى للطلب' : 'Commande minimum',
    minOrderPlaceholder: locale === 'ar' ? 'مثال: 1000 (اختياري)' : 'Ex: 1000 (facultatif)',
    estimatedDays: locale === 'ar' ? 'أيام التوصيل المتوقعة' : 'Jours de livraison estimés',
    estimatedDaysPlaceholder: locale === 'ar' ? 'مثال: 1' : 'Ex: 1',
    description: locale === 'ar' ? 'الوصف' : 'Description',
    descriptionPlaceholder: locale === 'ar' ? 'وصف إضافي للمنطقة (اختياري)' : 'Description supplémentaire (facultatif)',
    isActive: locale === 'ar' ? 'المنطقة نشطة' : 'Zone active',
    save: locale === 'ar' ? 'حفظ' : 'Enregistrer',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    saving: locale === 'ar' ? 'جاري الحفظ...' : 'Enregistrement...',
    required: locale === 'ar' ? 'مطلوب' : 'Requis',
    selected: locale === 'ar' ? 'محدد' : 'sélectionnée(s)',
    errorRequired: locale === 'ar' ? 'الرجاء ملء جميع الحقول المطلوبة' : 'Veuillez remplir tous les champs requis'
  }

  const handleWilayaToggle = (wilayaCode: string) => {
    setSelectedWilayas(prev =>
      prev.includes(wilayaCode)
        ? prev.filter(c => c !== wilayaCode)
        : [...prev, wilayaCode]
    )
  }

  const handleSelectAll = () => {
    setSelectedWilayas(ALGERIA_WILAYAS.map(w => w.code))
  }

  const handleClearAll = () => {
    setSelectedWilayas([])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Validation
    if (!zoneName.trim()) {
      setError(t.errorRequired)
      return
    }

    const zoneData = {
      zone_name: zoneName.trim(),
      zone_name_ar: zoneNameAr.trim() || null,
      zone_name_fr: zoneNameFr.trim() || null,
      wilaya_codes: selectedWilayas.length > 0 ? selectedWilayas : null,
      delivery_fee: parseInt(deliveryFee) || 0,
      free_delivery_threshold: freeDeliveryThreshold ? parseInt(freeDeliveryThreshold) : null,
      min_order_amount: minOrderAmount ? parseInt(minOrderAmount) : null,
      estimated_delivery_days: parseInt(estimatedDays) || 1,
      is_active: isActive,
      description: description.trim() || null,
      description_ar: descriptionAr.trim() || null,
      description_fr: descriptionFr.trim() || null
    }

    startTransition(async () => {
      try {
        let result

        if (isEditing && zone) {
          result = await updateDeliveryZone({
            zone_id: zone.id,
            ...zoneData,
            tenant_slug: tenantSlug
          })
        } else {
          result = await createDeliveryZone({
            tenant_id: tenantId,
            ...zoneData,
            tenant_slug: tenantSlug
          })
        }

        if (!result.success) {
          setError(result.error || 'Failed to save zone')
        } else {
          onClose()
          // Refresh the page to show updated zones
          window.location.reload()
        }
      } catch (err) {
        console.error('Error saving delivery zone:', err)
        setError(locale === 'ar'
          ? 'فشل حفظ منطقة التوصيل'
          : 'Échec de l\'enregistrement de la zone'
        )
      }
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <MapPin className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">
              {isEditing ? t.titleEdit : t.titleCreate}
            </h2>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
          {/* Zone Names */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.zoneName} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                placeholder={t.zoneNamePlaceholder}
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                disabled={isPending}
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.zoneNameAr}
                </label>
                <input
                  type="text"
                  value={zoneNameAr}
                  onChange={(e) => setZoneNameAr(e.target.value)}
                  placeholder={t.zoneNamePlaceholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right"
                  dir="rtl"
                  disabled={isPending}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.zoneNameFr}
                </label>
                <input
                  type="text"
                  value={zoneNameFr}
                  onChange={(e) => setZoneNameFr(e.target.value)}
                  placeholder={t.zoneNamePlaceholder}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  disabled={isPending}
                />
              </div>
            </div>
          </div>

          {/* Wilaya Selection */}
          <div>
            <div className={`flex items-center justify-between mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label className="block text-sm font-medium text-gray-700">
                {t.wilayas} ({selectedWilayas.length} {t.selected})
              </label>
              <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-xs text-blue-600 hover:text-blue-700"
                  disabled={isPending}
                >
                  {t.selectAll}
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="text-xs text-gray-600 hover:text-gray-700"
                  disabled={isPending}
                >
                  {t.clearAll}
                </button>
              </div>
            </div>
            <div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {ALGERIA_WILAYAS.map((wilaya) => {
                  const isSelected = selectedWilayas.includes(wilaya.code)
                  const wilayaName = locale === 'ar' ? wilaya.nameAr : wilaya.name

                  return (
                    <label
                      key={wilaya.code}
                      className={`flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-gray-50 ${isRTL ? 'flex-row-reverse' : ''} ${
                        isSelected ? 'bg-blue-50' : ''
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleWilayaToggle(wilaya.code)}
                        disabled={isPending}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{wilayaName}</span>
                    </label>
                  )
                })}
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {locale === 'ar'
                ? 'اترك فارغًا لتغطية كل الولايات'
                : 'Laissez vide pour couvrir toutes les wilayas'}
            </p>
          </div>

          {/* Delivery Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.deliveryFee} ({currency}) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                placeholder={t.deliveryFeePlaceholder}
                min="0"
                step="10"
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                disabled={isPending}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.freeDeliveryThreshold} ({currency})
              </label>
              <input
                type="number"
                value={freeDeliveryThreshold}
                onChange={(e) => setFreeDeliveryThreshold(e.target.value)}
                placeholder={t.freeDeliveryPlaceholder}
                min="0"
                step="100"
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                disabled={isPending}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.minOrderAmount} ({currency})
              </label>
              <input
                type="number"
                value={minOrderAmount}
                onChange={(e) => setMinOrderAmount(e.target.value)}
                placeholder={t.minOrderPlaceholder}
                min="0"
                step="100"
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                disabled={isPending}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.estimatedDays} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
                placeholder={t.estimatedDaysPlaceholder}
                min="1"
                max="30"
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
                disabled={isPending}
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t.description}
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descriptionPlaceholder}
              rows={3}
              className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${isRTL ? 'text-right' : ''}`}
              dir={isRTL ? 'rtl' : 'ltr'}
              disabled={isPending}
            />
          </div>

          {/* Active Status */}
          <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <input
              type="checkbox"
              id="isActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={isPending}
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 w-4 h-4"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700 cursor-pointer">
              {t.isActive}
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <div className={`bg-red-50 border border-red-200 rounded-lg p-3 ${isRTL ? 'text-right' : 'text-left'}`}>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className={`flex gap-3 pt-4 border-t ${isRTL ? 'flex-row-reverse' : ''}`}>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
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
