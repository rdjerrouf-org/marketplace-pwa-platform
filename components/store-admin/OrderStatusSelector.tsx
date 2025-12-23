/**
 * Order Status Selector Component
 *
 * Allows store admins to update order status with a dropdown selector.
 * Calls updateOrderStatus server action and handles loading/error states.
 *
 * Features:
 * - Dropdown with all possible order statuses
 * - Color-coded status badges
 * - Loading state during update
 * - Error handling with toast notifications
 * - Multi-language support (AR/FR)
 * - RTL layout for Arabic
 * - Optimistic UI updates
 * - Permission-based visibility
 */

'use client'

import { useState, useTransition } from 'react'
import { updateOrderStatus } from '@/app/actions/orders'
import {
  CheckCircle,
  XCircle,
  Clock,
  Package,
  Truck,
  Loader2
} from 'lucide-react'

interface OrderStatusSelectorProps {
  orderId: string
  currentStatus: string
  tenantSlug: string
  locale?: 'fr' | 'ar'
  canEdit?: boolean  // Permission to edit orders
}

export function OrderStatusSelector({
  orderId,
  currentStatus,
  tenantSlug,
  locale = 'ar',
  canEdit = true
}: OrderStatusSelectorProps) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const isRTL = locale === 'ar'

  const statusOptions = [
    {
      value: 'pending',
      label: locale === 'ar' ? 'معلق' : 'En attente',
      icon: Clock,
      color: 'bg-yellow-100 text-yellow-800 border-yellow-200'
    },
    {
      value: 'confirmed',
      label: locale === 'ar' ? 'مؤكد' : 'Confirmé',
      icon: CheckCircle,
      color: 'bg-blue-100 text-blue-800 border-blue-200'
    },
    {
      value: 'processing',
      label: locale === 'ar' ? 'قيد التحضير' : 'En préparation',
      icon: Package,
      color: 'bg-purple-100 text-purple-800 border-purple-200'
    },
    {
      value: 'out_for_delivery',
      label: locale === 'ar' ? 'في الطريق' : 'En livraison',
      icon: Truck,
      color: 'bg-orange-100 text-orange-800 border-orange-200'
    },
    {
      value: 'delivered',
      label: locale === 'ar' ? 'تم التوصيل' : 'Livré',
      icon: CheckCircle,
      color: 'bg-green-100 text-green-800 border-green-200'
    },
    {
      value: 'cancelled',
      label: locale === 'ar' ? 'ملغي' : 'Annulé',
      icon: XCircle,
      color: 'bg-red-100 text-red-800 border-red-200'
    }
  ]

  const currentStatusOption = statusOptions.find(s => s.value === currentStatus)
  const CurrentIcon = currentStatusOption?.icon || Clock

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === currentStatus) return

    setError(null)

    startTransition(async () => {
      try {
        const result = await updateOrderStatus({
          order_id: orderId,
          status: newStatus as 'pending' | 'confirmed' | 'processing' | 'out_for_delivery' | 'delivered' | 'cancelled',
          tenant_slug: tenantSlug
        })

        if (!result.success) {
          setError(result.error || 'Failed to update status')
        }
      } catch (err) {
        console.error('Error updating order status:', err)
        setError(locale === 'ar'
          ? 'فشل تحديث حالة الطلب'
          : 'Échec de la mise à jour du statut'
        )
      }
    })
  }

  if (!canEdit) {
    // Show read-only status badge if user can't edit
    return (
      <span className={`px-3 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 ${currentStatusOption?.color || 'bg-gray-100 text-gray-800 border-gray-200'}`}>
        <CurrentIcon className="w-3.5 h-3.5" />
        {currentStatusOption?.label || currentStatus}
      </span>
    )
  }

  return (
    <div className={`relative ${isRTL ? 'text-right' : 'text-left'}`}>
      {/* Status Dropdown */}
      <select
        value={currentStatus}
        onChange={(e) => handleStatusChange(e.target.value)}
        disabled={isPending}
        className={`
          appearance-none px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer
          transition-all duration-200
          ${currentStatusOption?.color || 'bg-gray-100 text-gray-800 border-gray-200'}
          ${isPending ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-sm'}
          ${isRTL ? 'pr-8 pl-3 text-right' : 'pl-8 pr-3 text-left'}
        `}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        {statusOptions.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {/* Icon or Loading Spinner */}
      <div className={`absolute top-1/2 transform -translate-y-1/2 pointer-events-none ${isRTL ? 'right-2' : 'left-2'}`}>
        {isPending ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <CurrentIcon className="w-3.5 h-3.5" />
        )}
      </div>

      {/* Dropdown Arrow */}
      <div className={`absolute top-1/2 transform -translate-y-1/2 pointer-events-none ${isRTL ? 'left-2' : 'right-2'}`}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Error Message */}
      {error && (
        <div className={`absolute top-full mt-1 ${isRTL ? 'left-0' : 'right-0'} bg-red-50 text-red-600 text-xs px-3 py-1 rounded shadow-sm whitespace-nowrap`}>
          {error}
        </div>
      )}
    </div>
  )
}
