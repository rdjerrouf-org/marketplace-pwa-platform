import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { getStoreAnalytics } from '@/app/actions/analytics'
import { exportAnalyticsToCSV } from '@/app/actions/exports'
import AnalyticsKPICards from '@/components/store-admin/AnalyticsKPICards'
import SalesChart from '@/components/store-admin/SalesChart'
import TopProductsList from '@/components/store-admin/TopProductsList'
import OrderStatusChart from '@/components/store-admin/OrderStatusChart'
import RecentOrdersList from '@/components/store-admin/RecentOrdersList'
import ExportButton from '@/components/store-admin/ExportButton'
import { Calendar } from 'lucide-react'

interface AnalyticsPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ locale?: string; days?: string }>
}

export const metadata = {
  title: 'Analytics - Store Admin',
  description: 'View store analytics and reports'
}

export default async function AnalyticsPage({ params, searchParams }: AnalyticsPageProps) {
  const { slug } = await params
  const { locale = 'ar', days = '30' } = await searchParams
  const daysBack = parseInt(days, 10) || 30

  // Get user and check permissions
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/stores/${slug}/auth/signin`)
  }

  // Get tenant
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, name_ar, name_fr')
    .eq('slug', slug)
    .single()

  if (!tenant) {
    redirect('/')
  }

  // Check if user is store admin
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('role, permissions')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${slug}`)
  }

  // Fetch analytics data
  const { data: analytics, error } = await getStoreAnalytics(tenant.id, daysBack)

  if (error || !analytics) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p className="font-medium">
            {locale === 'ar' ? 'خطأ في تحميل التحليلات' : 'Error loading analytics'}
          </p>
          <p className="text-sm mt-1">{error || 'Failed to load analytics data'}</p>
        </div>
      </div>
    )
  }

  const storeName = locale === 'ar' ? (tenant.name_ar || tenant.name) : (tenant.name_fr || tenant.name)
  const pageTitle = locale === 'ar' ? 'التحليلات والتقارير' : 'Analytics & Reports'
  const periodLabel = locale === 'ar' ? 'آخر' : 'Last'
  const daysLabel = locale === 'ar' ? 'يوم' : 'days'

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${locale === 'ar' ? 'rtl' : 'ltr'}`}>
      {/* Header */}
      <div className="mb-8">
        <div className={`flex flex-col sm:flex-row ${locale === 'ar' ? 'sm:flex-row-reverse' : ''} items-start sm:items-center justify-between gap-4 mb-2`}>
          <h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg">
              <Calendar className="w-5 h-5" />
              <span className="font-medium">
                {periodLabel} {daysBack} {daysLabel}
              </span>
            </div>
            <ExportButton
              onExport={async () => await exportAnalyticsToCSV(tenant.id, daysBack, locale)}
              filename={`analytics-${slug}-${daysBack}days-${new Date().toISOString().split('T')[0]}`}
              label={locale === 'ar' ? 'تصدير البيانات' : 'Exporter les Données'}
              locale={locale}
            />
          </div>
        </div>
        <p className="text-gray-600">{storeName}</p>
      </div>

      {/* Time Period Selector */}
      <div className="mb-6 flex gap-2">
        {[7, 14, 30, 90].map((period) => (
          <a
            key={period}
            href={`/stores/${slug}/admin/analytics?locale=${locale}&days=${period}`}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              daysBack === period
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            {period} {daysLabel}
          </a>
        ))}
      </div>

      {/* KPI Cards */}
      <div className="mb-8">
        <AnalyticsKPICards
          totalRevenue={analytics.totalRevenue}
          totalOrders={analytics.totalOrders}
          totalCustomers={analytics.totalCustomers}
          averageOrderValue={analytics.averageOrderValue}
          revenueChange={analytics.revenueChange}
          ordersChange={analytics.ordersChange}
          customersChange={analytics.customersChange}
          locale={locale}
        />
      </div>

      {/* Sales Chart */}
      <div className="mb-8">
        <SalesChart data={analytics.salesByDay} locale={locale} />
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Order Status Chart */}
        <OrderStatusChart data={analytics.ordersByStatus} locale={locale} />

        {/* Top Products */}
        <TopProductsList products={analytics.topProducts} storeSlug={slug} locale={locale} />
      </div>

      {/* Recent Orders */}
      <div>
        <RecentOrdersList orders={analytics.recentOrders} storeSlug={slug} locale={locale} />
      </div>
    </div>
  )
}
