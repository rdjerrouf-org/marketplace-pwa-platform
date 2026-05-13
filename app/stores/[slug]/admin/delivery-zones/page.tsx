import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import { DeliveryZonesList } from '@/components/store-admin/DeliveryZonesList'

interface DeliveryZonesPageProps {
  params: Promise<{
    slug: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
  }>
}

export default async function DeliveryZonesPage({ params, searchParams }: DeliveryZonesPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/delivery-zones`)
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

  // Check if user has settings permission (delivery zones are part of settings)
  if (!(storeAdmin.permissions as Record<string, boolean>)?.settings) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
  }

  // Get delivery zones for this tenant
  const { data: deliveryZones } = await supabase
    .from('delivery_zones')
    .select('*')
    .eq('tenant_id', tenant.id)
    .order('priority', { ascending: false })
    .order('zone_name')

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <DeliveryZonesList
        zones={(deliveryZones || []) as any}
        tenant={tenant}
        locale={locale}
        canManageZones={(storeAdmin.permissions as Record<string, boolean>)?.settings === true}
      />
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ searchParams }: DeliveryZonesPageProps) {
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'مناطق التوصيل' : 'Zones de livraison',
    description: locale === 'ar'
      ? 'إدارة مناطق التوصيل ورسوم الشحن'
      : 'Gérez les zones de livraison et les frais d\'expédition',
  }
}
