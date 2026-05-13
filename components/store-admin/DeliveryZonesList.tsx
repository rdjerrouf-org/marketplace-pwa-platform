'use client'

import { useState } from 'react'
import {
  MapPin,
  Plus,
  Edit3,
  Trash2,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { Database } from '@/lib/supabase/types'
import { DeliveryZoneModal } from './DeliveryZoneModal'
import { deleteDeliveryZone } from '@/app/actions/delivery-zones'

type DbTenant = Database['public']['Tables']['tenants']['Row']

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
  priority: number
}

interface DeliveryZonesListProps {
  zones: DeliveryZone[]
  tenant: DbTenant
  locale?: 'fr' | 'ar'
  canManageZones?: boolean
}

export function DeliveryZonesList({
  zones,
  tenant,
  locale = 'ar',
  canManageZones = true
}: DeliveryZonesListProps) {
  const [showModal, setShowModal] = useState(false)
  const [selectedZone, setSelectedZone] = useState<DeliveryZone | null>(null)
  const [deletingZoneId, setDeletingZoneId] = useState<string | null>(null)
  const isRTL = locale === 'ar'

  const t = {
    title: locale === 'ar' ? 'مناطق التوصيل' : 'Zones de livraison',
    description: locale === 'ar'
      ? `إدارة مناطق التوصيل ورسوم الشحن في متجر ${tenant.name_ar || tenant.name}`
      : `Gérez les zones de livraison et les frais du magasin ${tenant.name_fr || tenant.name}`,
    addZone: locale === 'ar' ? 'إضافة منطقة' : 'Ajouter une zone',
    zoneName: locale === 'ar' ? 'اسم المنطقة' : 'Nom de la zone',
    wilayas: locale === 'ar' ? 'الولايات' : 'Wilayas',
    deliveryFee: locale === 'ar' ? 'رسوم التوصيل' : 'Frais de livraison',
    freeDelivery: locale === 'ar' ? 'توصيل مجاني من' : 'Livraison gratuite à partir de',
    minOrder: locale === 'ar' ? 'الحد الأدنى للطلب' : 'Commande minimum',
    deliveryDays: locale === 'ar' ? 'أيام التوصيل' : 'Jours de livraison',
    status: locale === 'ar' ? 'الحالة' : 'Statut',
    active: locale === 'ar' ? 'نشط' : 'Actif',
    inactive: locale === 'ar' ? 'غير نشط' : 'Inactif',
    actions: locale === 'ar' ? 'الإجراءات' : 'Actions',
    edit: locale === 'ar' ? 'تعديل' : 'Modifier',
    delete: locale === 'ar' ? 'حذف' : 'Supprimer',
    noZones: locale === 'ar' ? 'لا توجد مناطق توصيل' : 'Aucune zone de livraison',
    noZonesDesc: locale === 'ar'
      ? 'ابدأ بإضافة منطقة توصيل لتحديد رسوم الشحن حسب الموقع'
      : 'Commencez par ajouter une zone de livraison pour définir les frais d\'expédition par emplacement',
    confirmDelete: locale === 'ar' ? 'هل أنت متأكد من حذف هذه المنطقة؟' : 'Êtes-vous sûr de supprimer cette zone ?',
    deleting: locale === 'ar' ? 'جاري الحذف...' : 'Suppression...',
    day: locale === 'ar' ? 'يوم' : 'jour',
    days: locale === 'ar' ? 'أيام' : 'jours',
    allWilayas: locale === 'ar' ? 'كل الولايات' : 'Toutes les wilayas'
  }

  const handleEdit = (zone: DeliveryZone) => {
    setSelectedZone(zone)
    setShowModal(true)
  }

  const handleDelete = async (zoneId: string) => {
    if (!confirm(t.confirmDelete)) return

    setDeletingZoneId(zoneId)

    const result = await deleteDeliveryZone({
      zone_id: zoneId,
      tenant_slug: tenant.slug
    })

    if (result.success) {
      // Refresh the page to show updated list
      window.location.reload()
    } else {
      alert(result.error || 'Failed to delete zone')
      setDeletingZoneId(null)
    }
  }

  const getWilayasDisplay = (wilayaCodes: string[] | null): string => {
    if (!wilayaCodes || wilayaCodes.length === 0) return t.allWilayas
    if (wilayaCodes.length > 3) {
      return `${wilayaCodes.length} ${locale === 'ar' ? 'ولاية' : 'wilayas'}`
    }
    return wilayaCodes.join(', ')
  }

  return (
    <div className={`${isRTL ? 'text-right' : 'text-left'}`}>
      {/* Header */}
      <div className="mb-8">
        <div className={`flex items-center justify-between mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <MapPin className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
          </div>
          {canManageZones && (
            <button
              onClick={() => {
                setSelectedZone(null)
                setShowModal(true)
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <Plus className="w-5 h-5" />
              {t.addZone}
            </button>
          )}
        </div>
        <p className="text-gray-600">{t.description}</p>
      </div>

      {/* Zones List */}
      {zones.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {zones.map((zone) => {
            const zoneName = locale === 'ar'
              ? (zone.zone_name_ar || zone.zone_name)
              : (zone.zone_name_fr || zone.zone_name)
            const description = locale === 'ar'
              ? (zone.description_ar || zone.description)
              : (zone.description_fr || zone.description)

            return (
              <div
                key={zone.id}
                className="bg-white rounded-lg shadow border border-gray-200 p-6"
              >
                <div className={`flex items-start justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <div className="flex-1">
                    <div className={`flex items-center gap-3 mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <h3 className="text-xl font-semibold text-gray-900">{zoneName}</h3>
                      {zone.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                          <CheckCircle className="w-3 h-3" />
                          {t.active}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded">
                          <XCircle className="w-3 h-3" />
                          {t.inactive}
                        </span>
                      )}
                    </div>
                    {description && (
                      <p className="text-sm text-gray-600 mb-3">{description}</p>
                    )}
                  </div>

                  {canManageZones && (
                    <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <button
                        onClick={() => handleEdit(zone)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                        title={t.edit}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(zone.id)}
                        disabled={deletingZoneId === zone.id}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                        title={t.delete}
                      >
                        {deletingZoneId === zone.id ? (
                          <span className="text-xs">{t.deleting}</span>
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">{t.wilayas}</p>
                    <p className="text-sm font-medium text-gray-900">
                      {getWilayasDisplay(zone.wilaya_codes)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-1">{t.deliveryFee}</p>
                    <p className="text-sm font-medium text-gray-900">
                      {zone.delivery_fee} {tenant.currency}
                    </p>
                  </div>

                  {zone.free_delivery_threshold && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">{t.freeDelivery}</p>
                      <p className="text-sm font-medium text-green-600">
                        {zone.free_delivery_threshold} {tenant.currency}
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs text-gray-500 mb-1">{t.deliveryDays}</p>
                    <p className="text-sm font-medium text-gray-900">
                      {zone.estimated_delivery_days} {zone.estimated_delivery_days === 1 ? t.day : t.days}
                    </p>
                  </div>

                  {zone.min_order_amount && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">{t.minOrder}</p>
                      <p className="text-sm font-medium text-gray-900">
                        {zone.min_order_amount} {tenant.currency}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow border border-gray-200 p-12 text-center">
          <MapPin className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">{t.noZones}</h3>
          <p className="text-gray-500 mb-6">{t.noZonesDesc}</p>
          {canManageZones && (
            <button
              onClick={() => {
                setSelectedZone(null)
                setShowModal(true)
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <Plus className="w-5 h-5" />
              {t.addZone}
            </button>
          )}
        </div>
      )}

      {/* Zone Modal */}
      {showModal && (
        <DeliveryZoneModal
          zone={selectedZone}
          tenantSlug={tenant.slug}
          tenantId={tenant.id}
          currency={tenant.currency ?? 'DZD'}
          locale={locale}
          onClose={() => {
            setShowModal(false)
            setSelectedZone(null)
          }}
        />
      )}
    </div>
  )
}
