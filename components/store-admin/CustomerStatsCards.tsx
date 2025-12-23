'use client'

import { Users, UserPlus, TrendingUp, Star, AlertCircle, DollarSign } from 'lucide-react'

/**
 * Customer Statistics Props
 *
 * Aggregate statistics about all customers for display in KPI cards.
 */
interface CustomerStatsCardsProps {
  stats: {
    totalCustomers: number          // Total number of customers
    newCustomers: number            // New customers in last 30 days
    returningCustomers: number      // Customers with 2-5 orders
    vipCustomers: number            // Customers with 6+ orders
    atRiskCustomers: number         // Customers inactive for 60+ days
    averageLifetimeValue: number    // Average total spent per customer
  }
  locale?: string  // Language locale (ar/fr)
}

/**
 * Format currency in Algerian Dinar
 *
 * @param amount - Amount in whole dinars (integer)
 * @returns Formatted string (e.g., "1,500 DZD")
 */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-DZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' DZD'
}

/**
 * Individual Stat Card Props
 */
interface StatCardProps {
  title: string          // Card title (translated)
  value: string          // Formatted value to display
  icon: React.ReactNode  // Icon component
  color: string          // Tailwind color class (e.g., 'blue')
  locale?: string        // Language locale
}

/**
 * Stat Card Component
 *
 * Displays a single statistic with icon and colored background.
 * Used to show customer metrics in a visually appealing way.
 */
function StatCard({ title, value, icon, color, locale }: StatCardProps) {
  const isRTL = locale === 'ar'

  // Color mapping for background and text
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
    indigo: 'bg-indigo-50 text-indigo-600'
  }

  return (
    <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
      <div className={`flex items-center ${isRTL ? 'flex-row-reverse' : ''} mb-4`}>
        {/* Icon with colored background */}
        <div className={`p-3 rounded-lg ${colorClasses[color as keyof typeof colorClasses]} ${isRTL ? 'ml-4' : 'mr-4'}`}>
          {icon}
        </div>
        {/* Empty space for balanced layout */}
        <div className="flex-1" />
      </div>
      {/* Title and value */}
      <div>
        <p className="text-sm text-gray-600 mb-1">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
    </div>
  )
}

/**
 * Customer Statistics Cards Component
 *
 * Displays 6 KPI cards showing customer metrics:
 * - Total customers
 * - New customers (last 30 days)
 * - Returning customers (2-5 orders)
 * - VIP customers (6+ orders)
 * - At-risk customers (inactive 60+ days)
 * - Average lifetime value
 *
 * Each card has a color-coded icon and formatted value.
 * Supports Arabic (RTL) and French (LTR) layouts.
 *
 * @example
 * <CustomerStatsCards
 *   stats={{
 *     totalCustomers: 150,
 *     newCustomers: 25,
 *     returningCustomers: 80,
 *     vipCustomers: 45,
 *     atRiskCustomers: 10,
 *     averageLifetimeValue: 5500
 *   }}
 *   locale="ar"
 * />
 */
export default function CustomerStatsCards({ stats, locale = 'ar' }: CustomerStatsCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {/* Total Customers */}
      <StatCard
        title={locale === 'ar' ? 'إجمالي العملاء' : 'Total Clients'}
        value={stats.totalCustomers.toString()}
        icon={<Users className="w-6 h-6" />}
        color="blue"
        locale={locale}
      />

      {/* New Customers (last 30 days) */}
      <StatCard
        title={locale === 'ar' ? 'عملاء جدد' : 'Nouveaux Clients'}
        value={stats.newCustomers.toString()}
        icon={<UserPlus className="w-6 h-6" />}
        color="green"
        locale={locale}
      />

      {/* Returning Customers (2-5 orders) */}
      <StatCard
        title={locale === 'ar' ? 'عملاء متكررون' : 'Clients Réguliers'}
        value={stats.returningCustomers.toString()}
        icon={<TrendingUp className="w-6 h-6" />}
        color="purple"
        locale={locale}
      />

      {/* VIP Customers (6+ orders) */}
      <StatCard
        title={locale === 'ar' ? 'عملاء VIP' : 'Clients VIP'}
        value={stats.vipCustomers.toString()}
        icon={<Star className="w-6 h-6" />}
        color="amber"
        locale={locale}
      />

      {/* At-Risk Customers (inactive 60+ days) */}
      <StatCard
        title={locale === 'ar' ? 'عملاء معرضون للمخاطر' : 'Clients à Risque'}
        value={stats.atRiskCustomers.toString()}
        icon={<AlertCircle className="w-6 h-6" />}
        color="red"
        locale={locale}
      />

      {/* Average Lifetime Value */}
      <StatCard
        title={locale === 'ar' ? 'متوسط قيمة العميل' : 'Valeur Moyenne Client'}
        value={formatCurrency(stats.averageLifetimeValue)}
        icon={<DollarSign className="w-6 h-6" />}
        color="indigo"
        locale={locale}
      />
    </div>
  )
}
