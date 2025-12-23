'use client'

import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { ar, fr } from 'date-fns/locale'
import { ShoppingBag } from 'lucide-react'

interface RecentOrdersListProps {
  orders: Array<{
    id: string
    order_number: string
    customer_name: string
    total: number
    status: string
    created_at: string
  }>
  storeSlug: string
  locale?: string
}

const STATUS_LABELS: Record<string, { ar: string; fr: string }> = {
  pending: { ar: 'قيد الانتظار', fr: 'En attente' },
  confirmed: { ar: 'مؤكد', fr: 'Confirmé' },
  processing: { ar: 'قيد المعالجة', fr: 'En cours' },
  out_for_delivery: { ar: 'قيد التوصيل', fr: 'En livraison' },
  delivered: { ar: 'تم التوصيل', fr: 'Livré' },
  cancelled: { ar: 'ملغي', fr: 'Annulé' }
}

const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  out_for_delivery: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800'
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-DZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' DZD'
}

export default function RecentOrdersList({ orders, storeSlug, locale = 'ar' }: RecentOrdersListProps) {
  const title = locale === 'ar' ? 'الطلبات الأخيرة' : 'Recent Orders'
  const viewAllLabel = locale === 'ar' ? 'عرض جميع الطلبات' : 'View All Orders'
  const dateLocale = locale === 'ar' ? ar : fr

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="text-center py-8 text-gray-500">
          <ShoppingBag className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>{locale === 'ar' ? 'لا توجد طلبات بعد' : 'No orders yet'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <Link
          href={`/stores/${storeSlug}/admin/orders`}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          {viewAllLabel} →
        </Link>
      </div>
      <div className="space-y-3">
        {orders.map((order) => (
          <Link
            key={order.id}
            href={`/stores/${storeSlug}/admin/orders?order=${order.id}`}
            className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <p className="font-medium text-gray-900">{order.order_number}</p>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {STATUS_LABELS[order.status]?.[locale === 'ar' ? 'ar' : 'fr'] || order.status}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>{order.customer_name}</span>
                <span>•</span>
                <span>
                  {formatDistanceToNow(new Date(order.created_at), {
                    addSuffix: true,
                    locale: dateLocale
                  })}
                </span>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="font-semibold text-gray-900">{formatCurrency(order.total)}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
