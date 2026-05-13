import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerClient } from '@/lib/supabase/server'
import { getCustomerDetails } from '@/app/actions/customers'
import { ArrowLeft, Mail, Phone, Calendar, ShoppingBag, DollarSign, TrendingUp } from 'lucide-react'
import { format } from 'date-fns'
import { ar, fr } from 'date-fns/locale'

/**
 * Customer Details Page Props
 */
interface CustomerDetailsPageProps {
  params: Promise<{ slug: string; id: string }>
  searchParams: Promise<{ locale?: string }>
}

/**
 * Segment badge colors and labels
 */
const SEGMENT_COLORS = {
  new: 'bg-green-100 text-green-800',
  returning: 'bg-blue-100 text-blue-800',
  vip: 'bg-amber-100 text-amber-800',
  'at-risk': 'bg-red-100 text-red-800'
}

const SEGMENT_LABELS = {
  new: { ar: 'جديد', fr: 'Nouveau' },
  returning: { ar: 'متكرر', fr: 'Régulier' },
  vip: { ar: 'VIP', fr: 'VIP' },
  'at-risk': { ar: 'معرض للخطر', fr: 'À Risque' }
}

const STATUS_LABELS = {
  pending: { ar: 'قيد الانتظار', fr: 'En attente' },
  confirmed: { ar: 'مؤكد', fr: 'Confirmé' },
  processing: { ar: 'قيد المعالجة', fr: 'En cours' },
  out_for_delivery: { ar: 'قيد التوصيل', fr: 'En livraison' },
  delivered: { ar: 'تم التوصيل', fr: 'Livré' },
  cancelled: { ar: 'ملغي', fr: 'Annulé' }
}

const STATUS_COLORS = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  processing: 'bg-indigo-100 text-indigo-800',
  out_for_delivery: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800'
}

/**
 * Format currency in Algerian Dinar
 */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-DZ', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount) + ' DZD'
}

/**
 * Customer Details Page
 *
 * Displays comprehensive information about a single customer including:
 * - Profile information (name, email, phone, join date)
 * - Customer segment badge
 * - Statistics (total orders, total spent, average order value)
 * - Complete order history with status and details
 *
 * Features:
 * - Back navigation to customers list
 * - Links to individual orders
 * - Multi-language support (AR/FR)
 * - RTL layout for Arabic
 * - Color-coded status badges
 */
export default async function CustomerDetailsPage({ params, searchParams }: CustomerDetailsPageProps) {
  const { slug, id } = await params
  const { locale = 'ar' } = await searchParams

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

  // Check customers permission
  const hasCustomersPermission = (storeAdmin.permissions as Record<string, boolean>)?.customers === true ||
    storeAdmin.role === 'owner'

  if (!hasCustomersPermission) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p className="font-medium">
            {locale === 'ar' ? 'غير مصرح' : 'Non autorisé'}
          </p>
        </div>
      </div>
    )
  }

  // Fetch customer details
  const { data: customerData, error } = await getCustomerDetails(tenant.id, id)

  if (error || !customerData) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p className="font-medium">
            {locale === 'ar' ? 'خطأ في تحميل العميل' : 'Erreur de chargement du client'}
          </p>
          <p className="text-sm mt-1">{error || 'Customer not found'}</p>
        </div>
      </div>
    )
  }

  const { customer, orders } = customerData
  const isRTL = locale === 'ar'
  const dateLocale = locale === 'ar' ? ar : fr

  const labels = {
    backToCustomers: locale === 'ar' ? 'العودة إلى العملاء' : 'Retour aux Clients',
    customerDetails: locale === 'ar' ? 'تفاصيل العميل' : 'Détails du Client',
    joinedOn: locale === 'ar' ? 'انضم في' : 'Inscrit le',
    totalOrders: locale === 'ar' ? 'إجمالي الطلبات' : 'Total Commandes',
    totalSpent: locale === 'ar' ? 'إجمالي المبلغ المنفق' : 'Total Dépensé',
    avgOrderValue: locale === 'ar' ? 'متوسط قيمة الطلب' : 'Valeur Moy. Commande',
    orderHistory: locale === 'ar' ? 'سجل الطلبات' : 'Historique des Commandes',
    order: locale === 'ar' ? 'طلب' : 'Commande',
    items: locale === 'ar' ? 'عناصر' : 'Articles',
    status: locale === 'ar' ? 'الحالة' : 'Statut',
    date: locale === 'ar' ? 'التاريخ' : 'Date',
    noOrders: locale === 'ar' ? 'لا توجد طلبات بعد' : 'Aucune commande encore'
  }

  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Back Button */}
      <Link
        href={`/stores/${slug}/admin/customers?locale=${locale}`}
        className={`inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}
      >
        <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
        <span>{labels.backToCustomers}</span>
      </Link>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{labels.customerDetails}</h1>
      </div>

      {/* Customer Profile Card */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-200 mb-6">
        <div className={`flex flex-col md:flex-row ${isRTL ? 'md:flex-row-reverse' : ''} gap-6`}>
          {/* Avatar */}
          <div className="flex-shrink-0">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-4xl font-bold">
              {(customer.full_name || customer.email)[0].toUpperCase()}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-2xl font-bold text-gray-900">
                {customer.full_name || customer.email}
              </h2>
              <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                  SEGMENT_COLORS[customer.segment as keyof typeof SEGMENT_COLORS]
                }`}
              >
                {SEGMENT_LABELS[customer.segment as keyof typeof SEGMENT_LABELS][locale === 'ar' ? 'ar' : 'fr']}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-600">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-gray-400" />
                <span>{customer.email}</span>
              </div>

              {customer.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <span>{customer.phone}</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-gray-400" />
                <span>
                  {labels.joinedOn} {format(new Date(customer.created_at), 'PPP', { locale: dateLocale })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Total Orders */}
        <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{labels.totalOrders}</p>
              <p className="text-2xl font-bold text-gray-900">{customer.totalOrders}</p>
            </div>
          </div>
        </div>

        {/* Total Spent */}
        <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-50 text-green-600 rounded-lg">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{labels.totalSpent}</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(customer.totalSpent)}</p>
            </div>
          </div>
        </div>

        {/* Average Order Value */}
        <div className="bg-white rounded-lg shadow p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{labels.avgOrderValue}</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(customer.averageOrderValue)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Order History */}
      <div className="bg-white rounded-lg shadow border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-gray-900">{labels.orderHistory}</h3>
        </div>

        {orders.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingBag className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-600">{labels.noOrders}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {orders.map((order) => (
              <Link
                key={order.id}
                href={`/stores/${slug}/admin/orders?order=${order.id}&locale=${locale}`}
                className="block p-6 hover:bg-gray-50 transition-colors"
              >
                <div className={`flex flex-col md:flex-row ${isRTL ? 'md:flex-row-reverse' : ''} justify-between gap-4`}>
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <p className="font-semibold text-gray-900">{order.order_number}</p>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] || 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {STATUS_LABELS[order.status as keyof typeof STATUS_LABELS]?.[locale === 'ar' ? 'ar' : 'fr'] || order.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {order.items_count} {labels.items} • {format(new Date(order.created_at), 'PPP', { locale: dateLocale })}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-gray-900">{formatCurrency(order.total)}</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
