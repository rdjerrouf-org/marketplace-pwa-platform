import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { getCustomers, getCustomerStats } from '@/app/actions/customers'
import { exportCustomersToCSV } from '@/app/actions/exports'
import CustomerStatsCards from '@/components/store-admin/CustomerStatsCards'
import CustomersList from '@/components/store-admin/CustomersList'
import ExportButton from '@/components/store-admin/ExportButton'

/**
 * Customer Management Page Props
 *
 * Async props for the customers list page including search and filter parameters.
 */
interface CustomersPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{
    locale?: string
    search?: string
    segment?: string
  }>
}

export const metadata = {
  title: 'Customers - Store Admin',
  description: 'Manage and view store customers'
}

/**
 * Store Admin Customers Page
 *
 * Displays a list of all customers who have placed orders at this store.
 * Includes search, filtering, and customer statistics.
 *
 * Features:
 * - Customer list with order statistics
 * - Search by name, email, or phone
 * - Filter by customer segment (new, returning, VIP, at-risk)
 * - Customer statistics overview
 * - Links to individual customer detail pages
 */
export default async function CustomersPage({ params, searchParams }: CustomersPageProps) {
  const { slug } = await params
  const { locale = 'ar', search, segment } = await searchParams

  // Check authentication
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/stores/${slug}/auth/signin`)
  }

  // Get tenant information
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, name_ar, name_fr')
    .eq('slug', slug)
    .single()

  if (!tenant) {
    redirect('/')
  }

  // Check store admin permissions
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('role, permissions')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${slug}`)
  }

  // Check if user has customers permission
  const hasCustomersPermission = (storeAdmin.permissions as Record<string, boolean>)?.customers === true ||
    storeAdmin.role === 'owner'

  if (!hasCustomersPermission) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p className="font-medium">
            {locale === 'ar' ? 'غير مصرح' : 'Non autorisé'}
          </p>
          <p className="text-sm mt-1">
            {locale === 'ar'
              ? 'ليس لديك صلاحية الوصول إلى إدارة العملاء'
              : "Vous n'avez pas la permission d'accéder à la gestion des clients"}
          </p>
        </div>
      </div>
    )
  }

  // Fetch customer statistics
  const { data: stats, error: statsError } = await getCustomerStats(tenant.id)

  // Fetch customers list
  const { data: customers, error: customersError } = await getCustomers(
    tenant.id,
    search,
    segment
  )

  // Handle errors
  if (statsError || customersError) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p className="font-medium">
            {locale === 'ar' ? 'خطأ في تحميل العملاء' : 'Erreur de chargement des clients'}
          </p>
          <p className="text-sm mt-1">
            {statsError || customersError || 'Failed to load customer data'}
          </p>
        </div>
      </div>
    )
  }

  const storeName = locale === 'ar' ? (tenant.name_ar || tenant.name) : (tenant.name_fr || tenant.name)
  const pageTitle = locale === 'ar' ? 'إدارة العملاء' : 'Gestion des clients'

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${locale === 'ar' ? 'rtl' : 'ltr'}`}>
      {/* Header */}
      <div className={`mb-8 flex flex-col sm:flex-row ${locale === 'ar' ? 'sm:flex-row-reverse' : ''} justify-between items-start sm:items-center gap-4`}>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1>
          <p className="text-gray-600 mt-2">{storeName}</p>
        </div>
        {/* Export Button */}
        <ExportButton
          onExport={async () => await exportCustomersToCSV(tenant.id, locale)}
          filename={`customers-${slug}-${new Date().toISOString().split('T')[0]}`}
          label={locale === 'ar' ? 'تصدير العملاء' : 'Exporter les Clients'}
          locale={locale}
        />
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="mb-8">
          <CustomerStatsCards stats={stats} locale={locale} />
        </div>
      )}

      {/* Customers List */}
      <CustomersList
        customers={customers || []}
        storeSlug={slug}
        locale={locale}
        currentSearch={search}
        currentSegment={segment}
      />
    </div>
  )
}
