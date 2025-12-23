'use client'

import { useState } from 'react'
import {
  Tag,
  Plus,
  Edit,
  Trash2,
  Copy,
  TrendingUp,
  Calendar,
  Users,
  Percent,
  DollarSign,
  Gift,
  Truck
} from 'lucide-react'
import {
  deletePromotion,
  type Promotion
} from '@/app/actions/promotions'

/**
 * Promotions List Props
 */
interface PromotionsListProps {
  promotions: Promotion[]
  tenantId: string
  locale?: string
  onRefresh: () => void
  onEdit: (promotion: Promotion) => void
  onAdd: () => void
}

/**
 * Promotions List Component
 *
 * Displays all store promotions with management actions.
 *
 * **Features**:
 * - Promotion cards with type badges
 * - Active/inactive status indicators
 * - Usage statistics
 * - Edit/delete actions
 * - Add new promotion button
 * - Multi-language support (AR/FR)
 * - RTL layout support
 *
 * @example
 * <PromotionsList
 *   promotions={promos}
 *   tenantId="tenant-123"
 *   locale="ar"
 *   onRefresh={fetchPromotions}
 *   onEdit={handleEdit}
 *   onAdd={handleAdd}
 * />
 */
export default function PromotionsList({
  promotions,
  tenantId,
  locale = 'ar',
  onRefresh,
  onEdit,
  onAdd
}: PromotionsListProps) {
  const isRTL = locale === 'ar'

  // Delete confirmation state
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  // Labels
  const labels = {
    title: locale === 'ar' ? 'العروض والخصومات' : 'Promotions et Réductions',
    description: locale === 'ar' ? 'إدارة الخصومات والعروض الترويجية' : 'Gérez vos codes de réduction et promotions',
    addPromotion: locale === 'ar' ? 'إضافة عرض' : 'Ajouter une Promotion',
    edit: locale === 'ar' ? 'تعديل' : 'Modifier',
    delete: locale === 'ar' ? 'حذف' : 'Supprimer',
    copy: locale === 'ar' ? 'نسخ الكود' : 'Copier le Code',
    active: locale === 'ar' ? 'نشط' : 'Actif',
    inactive: locale === 'ar' ? 'غير نشط' : 'Inactif',
    featured: locale === 'ar' ? 'مميز' : 'En Vedette',
    uses: locale === 'ar' ? 'استخدام' : 'Utilisations',
    unlimited: locale === 'ar' ? 'غير محدود' : 'Illimité',
    expired: locale === 'ar' ? 'منتهي' : 'Expiré',
    upcoming: locale === 'ar' ? 'قريباً' : 'À Venir',
    confirmDeleteTitle: locale === 'ar' ? 'تأكيد الحذف' : 'Confirmer la Suppression',
    confirmDeleteText: locale === 'ar'
      ? 'هل أنت متأكد أنك تريد حذف هذا العرض؟'
      : 'Êtes-vous sûr de vouloir supprimer cette promotion?',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    confirm: locale === 'ar' ? 'تأكيد' : 'Confirmer',
    noPromotions: locale === 'ar' ? 'لا توجد عروض' : 'Aucune Promotion',
    noPromotionsText: locale === 'ar'
      ? 'لم تتم إضافة أي عروض ترويجية بعد'
      : 'Aucune promotion n\'a encore été ajoutée',
    percentage: locale === 'ar' ? 'نسبة مئوية' : 'Pourcentage',
    fixed: locale === 'ar' ? 'مبلغ ثابت' : 'Montant Fixe',
    buyXGetY: locale === 'ar' ? 'اشتري X واحصل على Y' : 'Achetez X Obtenez Y',
    freeShipping: locale === 'ar' ? 'توصيل مجاني' : 'Livraison Gratuite',
    minPurchase: locale === 'ar' ? 'الحد الأدنى للشراء' : 'Achat Minimum',
    startsAt: locale === 'ar' ? 'يبدأ في' : 'Commence le',
    endsAt: locale === 'ar' ? 'ينتهي في' : 'Se Termine le'
  }

  /**
   * Promotion type labels and icons
   */
  const typeInfo = {
    percentage: { label: labels.percentage, icon: Percent, color: 'blue' },
    fixed: { label: labels.fixed, icon: DollarSign, color: 'green' },
    buy_x_get_y: { label: labels.buyXGetY, icon: Gift, color: 'purple' },
    free_shipping: { label: labels.freeShipping, icon: Truck, color: 'yellow' }
  }

  /**
   * Get promotion status
   */
  const getPromotionStatus = (promotion: Promotion) => {
    const now = new Date()
    const startsAt = new Date(promotion.starts_at)
    const endsAt = promotion.ends_at ? new Date(promotion.ends_at) : null

    if (!promotion.is_active) return 'inactive'
    if (startsAt > now) return 'upcoming'
    if (endsAt && endsAt < now) return 'expired'
    return 'active'
  }

  /**
   * Handle Copy Code
   */
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    // Could show a toast notification here
  }

  /**
   * Handle Delete Promotion
   */
  const handleDelete = async (promotionId: string) => {
    setDeletingId(promotionId)
    try {
      const { error } = await deletePromotion(promotionId, tenantId)
      if (error) throw new Error(error)
      onRefresh()
      setConfirmDelete(null)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete promotion')
    } finally {
      setDeletingId(null)
    }
  }

  /**
   * Format Date
   */
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  return (
    <div className={`${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className={`mb-8 flex flex-col sm:flex-row ${isRTL ? 'sm:flex-row-reverse' : ''} justify-between items-start sm:items-center gap-4`}>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Tag className="w-8 h-8 text-blue-600" />
            {labels.title}
          </h1>
          <p className="text-gray-600 mt-2">{labels.description}</p>
        </div>

        {/* Add Promotion Button */}
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>{labels.addPromotion}</span>
        </button>
      </div>

      {/* Promotions Grid */}
      {promotions.length === 0 ? (
        // Empty State
        <div className="bg-white rounded-lg shadow border border-gray-200 p-12 text-center">
          <Tag className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">{labels.noPromotions}</h3>
          <p className="text-gray-600 mb-6">{labels.noPromotionsText}</p>
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span>{labels.addPromotion}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {promotions.map((promotion) => {
            const status = getPromotionStatus(promotion)
            const typeData = typeInfo[promotion.type]

            return (
              <div
                key={promotion.id}
                className={`bg-white rounded-lg shadow border border-gray-200 p-6 ${
                  status === 'inactive' || status === 'expired' ? 'opacity-60' : ''
                }`}
              >
                {/* Header with Code */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <typeData.icon className={`w-5 h-5 text-${typeData.color}-600`} />
                      <span className={`text-xs font-medium px-2 py-0.5 rounded bg-${typeData.color}-100 text-${typeData.color}-800`}>
                        {typeData.label}
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-900 text-lg">{promotion.code}</h3>
                    <p className="text-sm text-gray-600 mt-1">{promotion.name}</p>
                  </div>

                  {/* Copy Button */}
                  <button
                    onClick={() => handleCopyCode(promotion.code)}
                    className="p-2 hover:bg-gray-100 rounded transition-colors"
                    title={labels.copy}
                  >
                    <Copy className="w-4 h-4 text-gray-600" />
                  </button>
                </div>

                {/* Description */}
                {promotion.description && (
                  <p className="text-sm text-gray-600 mb-4">{promotion.description}</p>
                )}

                {/* Discount Value */}
                <div className="mb-4">
                  {promotion.type === 'percentage' && (
                    <div className="text-2xl font-bold text-green-600">
                      {promotion.discount_value}% {locale === 'ar' ? 'خصم' : 'de Réduction'}
                    </div>
                  )}
                  {promotion.type === 'fixed' && (
                    <div className="text-2xl font-bold text-green-600">
                      {promotion.discount_value} {locale === 'ar' ? 'دج خصم' : 'DZD de Réduction'}
                    </div>
                  )}
                  {promotion.type === 'free_shipping' && (
                    <div className="text-2xl font-bold text-green-600">
                      {labels.freeShipping}
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div className="space-y-2 mb-4 text-sm text-gray-600">
                  {/* Min Purchase */}
                  {promotion.min_purchase_amount > 0 && (
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      <span>{labels.minPurchase}: {promotion.min_purchase_amount} DZD</span>
                    </div>
                  )}

                  {/* Usage Stats */}
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>
                      {labels.uses}: {promotion.current_uses}
                      {promotion.max_uses ? ` / ${promotion.max_uses}` : ` (${labels.unlimited})`}
                    </span>
                  </div>

                  {/* Start Date */}
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span>{labels.startsAt}: {formatDate(promotion.starts_at)}</span>
                  </div>

                  {/* End Date */}
                  {promotion.ends_at && (
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>{labels.endsAt}: {formatDate(promotion.ends_at)}</span>
                    </div>
                  )}
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                      status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : status === 'upcoming'
                        ? 'bg-blue-100 text-blue-800'
                        : status === 'expired'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {status === 'active' ? labels.active :
                     status === 'upcoming' ? labels.upcoming :
                     status === 'expired' ? labels.expired :
                     labels.inactive}
                  </span>

                  {promotion.is_featured && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      {labels.featured}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  {/* Edit Button */}
                  <button
                    onClick={() => onEdit(promotion)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors text-sm font-medium"
                  >
                    <Edit className="w-4 h-4" />
                    <span>{labels.edit}</span>
                  </button>

                  {/* Delete Button */}
                  {confirmDelete === promotion.id ? (
                    <div className="flex-1 flex gap-2">
                      <button
                        onClick={() => setConfirmDelete(null)}
                        className="flex-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
                        disabled={deletingId === promotion.id}
                      >
                        {labels.cancel}
                      </button>
                      <button
                        onClick={() => handleDelete(promotion.id)}
                        className="flex-1 px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                        disabled={deletingId === promotion.id}
                      >
                        {deletingId === promotion.id ? '...' : labels.confirm}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(promotion.id)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors text-sm font-medium"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>{labels.delete}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
