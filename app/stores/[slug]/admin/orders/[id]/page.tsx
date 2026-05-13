import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import { OrderDetailView } from '@/components/store-admin/OrderDetailView'
import { getOrderWithEnhancements } from '@/app/actions/order-enhancements'

interface OrderDetailPageProps {
  params: Promise<{
    slug: string
    id: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
  }>
}

export default async function OrderDetailPage({ params, searchParams }: OrderDetailPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/orders/${resolvedParams.id}`)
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

  // Check if user is authorized to access this store's admin
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .single()

  if (!storeAdmin || !(storeAdmin.permissions as Record<string, boolean>)?.orders) {
    redirect(`/stores/${resolvedParams.slug}?locale=${locale}`)
  }

  // Get order with enhancements
  const { data, error } = await getOrderWithEnhancements(resolvedParams.id, tenant.id)

  if (error || !data) {
    redirect(`/stores/${resolvedParams.slug}/admin/orders?locale=${locale}`)
  }

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <OrderDetailView
        order={data.order}
        notes={data.notes}
        refunds={data.refunds}
        tenant={tenant}
        locale={locale}
        canEdit={(storeAdmin.permissions as Record<string, boolean>)?.orders === true}
      />
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ params, searchParams }: OrderDetailPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? `تفاصيل الطلب` : `Détails de la commande`,
    description: locale === 'ar'
      ? 'عرض تفاصيل الطلب والملاحظات والمرتجعات'
      : 'Voir les détails de la commande, les notes et les remboursements',
  }
}
