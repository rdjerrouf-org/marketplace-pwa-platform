import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { CheckoutPageClient } from './CheckoutPageClient'

interface CheckoutPageProps {
  params: Promise<{
    slug: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
  }>
}

export default async function CheckoutPage({ params, searchParams }: CheckoutPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'fr') as 'fr' | 'ar'
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/checkout`)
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

  // Get user profile for pre-filling form
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  // Get cart items for this tenant
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(`
      id,
      quantity,
      products (
        id,
        name,
        name_ar,
        name_fr,
        price,
        image_url,
        unit,
        stock_quantity
      )
    `)
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)

  // Note: We no longer redirect if cart is empty here, because we'll sync
  // the localStorage cart to the database first via CheckoutPageClient
  // The user will see their cart items after the sync completes

  return (
    <CheckoutPageClient
      tenant={tenant}
      cartItems={cartItems || []}
      userProfile={profile}
      locale={locale}
    />
  )
}

export async function generateMetadata({ params, searchParams }: CheckoutPageProps) {
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'إتمام الطلب' : 'Finaliser la commande',
    description: locale === 'ar'
      ? 'راجع طلبك وأكمل عملية الشراء'
      : 'Vérifiez votre commande et finalisez votre achat',
  }
}

export function generateViewport() {
  return {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 1,
    themeColor: '#10B981',
  }
}