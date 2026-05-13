import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import { StoreInventoryList } from '@/components/store-admin/StoreInventoryList'

interface StoreInventoryPageProps {
  params: Promise<{
    slug: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
    status?: 'all' | 'low_stock' | 'out_of_stock'
  }>
}

export default async function StoreInventoryPage({ params, searchParams }: StoreInventoryPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const statusFilter = resolvedSearchParams.status || 'all'
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/inventory`)
  }

  // Get tenant information
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', resolvedParams.slug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    redirect('/')
  }

  // Check if user is authorized store admin
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${resolvedParams.slug}?locale=${locale}`)
  }

  // Check if user has products permission (required for inventory management)
  if (!(storeAdmin.permissions as Record<string, boolean>)?.products) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
  }

  // Get products with inventory information
  const { data: products } = await supabase
    .from('products')
    .select('id, name, name_ar, name_fr, sku, stock_quantity, low_stock_threshold, unit, image_url, is_active')
    .eq('tenant_id', tenant.id)
    .order('name')

  // Get recent inventory transactions (last 50)
  const { data: recentTransactions } = await supabase
    .from('inventory_transactions')
    .select(`
      id,
      transaction_type,
      quantity_change,
      quantity_after,
      reason,
      reason_ar,
      reason_fr,
      notes,
      created_at,
      product_id,
      created_by
    `)
    .eq('tenant_id', tenant.id)
    .order('created_at', { ascending: false })
    .limit(50)

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <StoreInventoryList
        products={(products || []) as any}
        recentTransactions={(recentTransactions || []) as any}
        tenant={tenant}
        locale={locale}
        statusFilter={statusFilter}
        canManageInventory={(storeAdmin.permissions as Record<string, boolean>)?.products === true}
      />
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ searchParams }: StoreInventoryPageProps) {
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'إدارة المخزون' : 'Gestion des stocks',
    description: locale === 'ar'
      ? 'إدارة مخزون المنتجات وتتبع الكميات'
      : 'Gérez l\'inventaire des produits et suivez les quantités',
  }
}
