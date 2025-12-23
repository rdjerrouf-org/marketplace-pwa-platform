'use client'

import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, BarChart3 } from 'lucide-react'

interface KPICardsProps {
  totalRevenue: number
  totalOrders: number
  totalCustomers: number
  averageOrderValue: number
  revenueChange: number
  ordersChange: number
  customersChange: number
  locale?: string
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-DZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' DZD'
}

function formatPercentage(value: number): string {
  const sign = value >= 0 ? '+' : ''
  return `${sign}${value.toFixed(1)}%`
}

interface KPICardProps {
  title: string
  value: string
  change: number
  icon: React.ReactNode
  locale?: string
}

function KPICard({ title, value, change, icon, locale }: KPICardProps) {
  const isPositive = change >= 0
  const isRTL = locale === 'ar'

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg bg-blue-50 text-blue-600 ${isRTL ? 'ml-4' : 'mr-4'}`}>
          {icon}
        </div>
        <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
          {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
          <span className="font-medium">{formatPercentage(change)}</span>
        </div>
      </div>
      <div>
        <p className="text-sm text-gray-600 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}

export default function AnalyticsKPICards({
  totalRevenue,
  totalOrders,
  totalCustomers,
  averageOrderValue,
  revenueChange,
  ordersChange,
  customersChange,
  locale = 'ar'
}: KPICardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <KPICard
        title={locale === 'ar' ? 'إجمالي الإيرادات' : 'Total Revenue'}
        value={formatCurrency(totalRevenue)}
        change={revenueChange}
        icon={<DollarSign className="w-6 h-6" />}
        locale={locale}
      />
      <KPICard
        title={locale === 'ar' ? 'إجمالي الطلبات' : 'Total Orders'}
        value={totalOrders.toString()}
        change={ordersChange}
        icon={<ShoppingCart className="w-6 h-6" />}
        locale={locale}
      />
      <KPICard
        title={locale === 'ar' ? 'إجمالي العملاء' : 'Total Customers'}
        value={totalCustomers.toString()}
        change={customersChange}
        icon={<Users className="w-6 h-6" />}
        locale={locale}
      />
      <KPICard
        title={locale === 'ar' ? 'متوسط قيمة الطلب' : 'Avg Order Value'}
        value={formatCurrency(averageOrderValue)}
        change={0}
        icon={<BarChart3 className="w-6 h-6" />}
        locale={locale}
      />
    </div>
  )
}
