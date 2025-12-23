'use client'

import Link from 'next/link'
import { Package, TrendingUp } from 'lucide-react'

interface TopProductsListProps {
  products: Array<{
    id: string
    name: string
    revenue: number
    quantity: number
    orders: number
  }>
  storeSlug: string
  locale?: string
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-DZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' DZD'
}

export default function TopProductsList({ products, storeSlug, locale = 'ar' }: TopProductsListProps) {
  const title = locale === 'ar' ? 'أفضل المنتجات مبيعاً' : 'Top Selling Products'
  const revenueLabel = locale === 'ar' ? 'الإيرادات' : 'Revenue'
  const quantityLabel = locale === 'ar' ? 'الكمية' : 'Quantity'
  const ordersLabel = locale === 'ar' ? 'الطلبات' : 'Orders'
  const viewAllLabel = locale === 'ar' ? 'عرض جميع المنتجات' : 'View All Products'

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
        <div className="text-center py-8 text-gray-500">
          <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>{locale === 'ar' ? 'لا توجد مبيعات بعد' : 'No sales yet'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        <Link
          href={`/stores/${storeSlug}/admin/products`}
          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          {viewAllLabel} →
        </Link>
      </div>
      <div className="space-y-4">
        {products.map((product, index) => (
          <Link
            key={product.id}
            href={`/stores/${storeSlug}/admin/products/${product.id}`}
            className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              {index + 1}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900 truncate">{product.name}</p>
              <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                <span>{formatCurrency(product.revenue)}</span>
                <span>•</span>
                <span>{product.quantity} {locale === 'ar' ? 'وحدة' : 'units'}</span>
                <span>•</span>
                <span>{product.orders} {ordersLabel.toLowerCase()}</span>
              </div>
            </div>
            <TrendingUp className="w-5 h-5 text-green-600 flex-shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  )
}
