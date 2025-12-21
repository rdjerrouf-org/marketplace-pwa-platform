import { createServerClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { OrderDetails } from '@/components/shop/OrderDetails'
import { RetryPaymentButton } from '@/components/shop/RetryPaymentButton'

interface OrderDetailPageProps {
  params: Promise<{
    slug: string
    id: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
    success?: string
    payment?: 'success' | 'failed'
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
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/orders/${resolvedParams.id}`)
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

  // Get order details
  const { data: order, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (
        id,
        quantity,
        unit_price,
        total_price,
        product_name,
        products (
          id,
          name,
          name_ar,
          name_fr,
          image_url
        )
      )
    `)
    .eq('id', resolvedParams.id)
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .single()

  if (error || !order) {
    notFound()
  }

  const isRTL = locale === 'ar'
  const showSuccessMessage = resolvedSearchParams.success === 'true'
  const paymentStatus = resolvedSearchParams.payment

  return (
    <div className={`min-h-screen bg-gray-50 py-8 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          {/* Payment Success Message */}
          {paymentStatus === 'success' && (
            <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-md">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className={`${isRTL ? 'mr-3' : 'ml-3'}`}>
                  <h3 className="text-sm font-medium text-green-800">
                    {locale === 'ar' ? '✓ تم الدفع بنجاح!' : '✓ Paiement réussi !'}
                  </h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>
                      {locale === 'ar'
                        ? 'تم استلام الدفع بنجاح. سيتم معالجة طلبك وشحنه قريباً.'
                        : 'Le paiement a été reçu avec succès. Votre commande sera traitée et expédiée sous peu.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Payment Failed Message */}
          {paymentStatus === 'failed' && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-md">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className={`${isRTL ? 'mr-3' : 'ml-3'} flex-1`}>
                  <h3 className="text-sm font-medium text-red-800">
                    {locale === 'ar' ? '✗ فشل الدفع' : '✗ Échec du paiement'}
                  </h3>
                  <div className="mt-2 text-sm text-red-700">
                    <p>
                      {locale === 'ar'
                        ? 'لم يتم إكمال الدفع. طلبك لا يزال قيد الانتظار. يمكنك إعادة المحاولة أدناه.'
                        : 'Le paiement n\'a pas été complété. Votre commande est toujours en attente. Vous pouvez réessayer ci-dessous.'}
                    </p>
                  </div>
                  <RetryPaymentButton orderId={resolvedParams.id} locale={locale} />
                </div>
              </div>
            </div>
          )}

          {/* Order Success Message */}
          {showSuccessMessage && !paymentStatus && (
            <div className="mb-8 p-4 bg-green-50 border border-green-200 rounded-md">
              <div className="flex">
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-green-800">
                    {locale === 'ar' ? 'تم إنشاء الطلب بنجاح!' : 'Commande créée avec succès !'}
                  </h3>
                  <div className="mt-2 text-sm text-green-700">
                    <p>
                      {locale === 'ar'
                        ? 'سيتم الاتصال بك قريباً لتأكيد الطلب وتحديد موعد التوصيل.'
                        : 'Vous serez contacté prochainement pour confirmer la commande et planifier la livraison.'
                      }
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <OrderDetails
            order={order}
            tenant={tenant}
            locale={locale}
          />
        </div>
      </div>
    </div>
  )
}

export async function generateMetadata({ params, searchParams }: OrderDetailPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? `تفاصيل الطلب #${resolvedParams.id.slice(-8)}` : `Commande #${resolvedParams.id.slice(-8)}`,
    description: locale === 'ar'
      ? 'تفاصيل الطلب ومتابعة حالة التوصيل'
      : 'Détails de la commande et suivi du statut de livraison',
  }
}