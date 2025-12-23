'use client'

import { useState } from 'react'
import {
  Package,
  MapPin,
  User,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  Printer,
  FileText,
  MessageSquare,
  RefreshCcw,
  ArrowLeft,
  CheckCircle,
  Clock,
  XCircle
} from 'lucide-react'
import Link from 'next/link'
import { OrderNotes } from './OrderNotes'
import { OrderRefunds } from './OrderRefunds'
import { PrintInvoice } from './PrintInvoice'
import type { OrderNote, OrderRefund } from '@/app/actions/order-enhancements'
import type { Database } from '@/lib/supabase/types'

type DbTenant = Database['public']['Tables']['tenants']['Row']

interface OrderDetailViewProps {
  order: any
  notes: OrderNote[]
  refunds: OrderRefund[]
  tenant: DbTenant
  locale: 'fr' | 'ar'
  canEdit: boolean
}

export function OrderDetailView({
  order,
  notes: initialNotes,
  refunds: initialRefunds,
  tenant,
  locale,
  canEdit
}: OrderDetailViewProps) {
  const isRTL = locale === 'ar'
  const [activeTab, setActiveTab] = useState<'details' | 'notes' | 'refunds'>('details')
  const [showPrint, setShowPrint] = useState(false)

  // Labels
  const labels = {
    backToOrders: locale === 'ar' ? 'العودة للطلبات' : 'Retour aux Commandes',
    orderDetails: locale === 'ar' ? 'تفاصيل الطلب' : 'Détails de la Commande',
    orderNumber: locale === 'ar' ? 'رقم الطلب' : 'N° Commande',
    status: locale === 'ar' ? 'الحالة' : 'Statut',
    paymentStatus: locale === 'ar' ? 'حالة الدفع' : 'Statut Paiement',
    orderDate: locale === 'ar' ? 'تاريخ الطلب' : 'Date de Commande',
    customerInfo: locale === 'ar' ? 'معلومات العميل' : 'Informations Client',
    name: locale === 'ar' ? 'الاسم' : 'Nom',
    phone: locale === 'ar' ? 'الهاتف' : 'Téléphone',
    email: locale === 'ar' ? 'البريد الإلكتروني' : 'Email',
    deliveryAddress: locale === 'ar' ? 'عنوان التوصيل' : 'Adresse de Livraison',
    wilaya: locale === 'ar' ? 'الولاية' : 'Wilaya',
    commune: locale === 'ar' ? 'البلدية' : 'Commune',
    orderItems: locale === 'ar' ? 'المنتجات' : 'Produits',
    product: locale === 'ar' ? 'المنتج' : 'Produit',
    quantity: locale === 'ar' ? 'الكمية' : 'Quantité',
    unitPrice: locale === 'ar' ? 'السعر' : 'Prix Unitaire',
    total: locale === 'ar' ? 'المجموع' : 'Total',
    subtotal: locale === 'ar' ? 'المجموع الفرعي' : 'Sous-total',
    deliveryFee: locale === 'ar' ? 'رسوم التوصيل' : 'Frais de Livraison',
    discount: locale === 'ar' ? 'الخصم' : 'Réduction',
    grandTotal: locale === 'ar' ? 'المجموع الإجمالي' : 'Total Général',
    printInvoice: locale === 'ar' ? 'طباعة الفاتورة' : 'Imprimer Facture',
    tabDetails: locale === 'ar' ? 'التفاصيل' : 'Détails',
    tabNotes: locale === 'ar' ? 'الملاحظات' : 'Notes',
    tabRefunds: locale === 'ar' ? 'المرتجعات' : 'Remboursements',
    pending: locale === 'ar' ? 'قيد الانتظار' : 'En Attente',
    confirmed: locale === 'ar' ? 'مؤكد' : 'Confirmé',
    preparing: locale === 'ar' ? 'قيد التحضير' : 'En Préparation',
    ready: locale === 'ar' ? 'جاهز للتوصيل' : 'Prêt',
    delivering: locale === 'ar' ? 'قيد التوصيل' : 'En Livraison',
    delivered: locale === 'ar' ? 'تم التوصيل' : 'Livré',
    cancelled: locale === 'ar' ? 'ملغي' : 'Annulé',
    paid: locale === 'ar' ? 'مدفوع' : 'Payé',
    unpaid: locale === 'ar' ? 'غير مدفوع' : 'Non Payé',
    promotionApplied: locale === 'ar' ? 'تم تطبيق كود الخصم' : 'Code Promo Appliqué'
  }

  // Status colors
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      preparing: 'bg-purple-100 text-purple-800',
      ready: 'bg-cyan-100 text-cyan-800',
      delivering: 'bg-orange-100 text-orange-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  const getPaymentStatusColor = (status: string) => {
    return status === 'paid'
      ? 'bg-green-100 text-green-800'
      : 'bg-red-100 text-red-800'
  }

  // Format price
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat(locale === 'ar' ? 'ar-DZ' : 'fr-DZ', {
      style: 'decimal',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(price) + ' DZD'
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className={`${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className={`mb-6 flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div className={`flex items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Link
            href={`/stores/${tenant.slug}/admin/orders?locale=${locale}`}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{labels.orderDetails}</h1>
            <p className="text-gray-600 mt-1">{order.order_number}</p>
          </div>
        </div>

        {/* Print Button */}
        <button
          onClick={() => setShowPrint(true)}
          className={`flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
        >
          <Printer className="w-5 h-5" />
          <span>{labels.printInvoice}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <div className={`flex gap-8 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <button
            onClick={() => setActiveTab('details')}
            className={`pb-4 px-2 border-b-2 font-medium transition-colors ${isRTL ? 'flex-row-reverse' : ''} flex items-center gap-2 ${
              activeTab === 'details'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span>{labels.tabDetails}</span>
          </button>
          <button
            onClick={() => setActiveTab('notes')}
            className={`pb-4 px-2 border-b-2 font-medium transition-colors ${isRTL ? 'flex-row-reverse' : ''} flex items-center gap-2 ${
              activeTab === 'notes'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <MessageSquare className="w-5 h-5" />
            <span>{labels.tabNotes} ({initialNotes.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('refunds')}
            className={`pb-4 px-2 border-b-2 font-medium transition-colors ${isRTL ? 'flex-row-reverse' : ''} flex items-center gap-2 ${
              activeTab === 'refunds'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            <RefreshCcw className="w-5 h-5" />
            <span>{labels.tabRefunds} ({initialRefunds.length})</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'details' && (
        <div className="space-y-6">
          {/* Order Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg shadow p-4">
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Package className="w-8 h-8 text-blue-600" />
                <div>
                  <p className="text-sm text-gray-600">{labels.status}</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-1 ${getStatusColor(order.status)}`}>
                    {labels[order.status as keyof typeof labels] || order.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <DollarSign className="w-8 h-8 text-green-600" />
                <div>
                  <p className="text-sm text-gray-600">{labels.paymentStatus}</p>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium mt-1 ${getPaymentStatusColor(order.payment_status)}`}>
                    {order.payment_status === 'paid' ? labels.paid : labels.unpaid}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4">
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Calendar className="w-8 h-8 text-purple-600" />
                <div>
                  <p className="text-sm text-gray-600">{labels.orderDate}</p>
                  <p className="font-medium mt-1">{formatDate(order.created_at)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Customer Information */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <User className="w-6 h-6 text-blue-600" />
              {labels.customerInfo}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <User className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">{labels.name}</p>
                  <p className="font-medium">{order.customer_name}</p>
                </div>
              </div>
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Phone className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">{labels.phone}</p>
                  <p className="font-medium" dir="ltr">{order.customer_phone}</p>
                </div>
              </div>
              {order.customer_email && (
                <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <Mail className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">{labels.email}</p>
                    <p className="font-medium" dir="ltr">{order.customer_email}</p>
                  </div>
                </div>
              )}
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <MapPin className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-600">{labels.deliveryAddress}</p>
                  <p className="font-medium">{order.delivery_address}</p>
                  {order.wilaya && (
                    <p className="text-sm text-gray-600 mt-1">
                      {order.wilaya} {order.commune && `- ${order.commune}`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold mb-4">{labels.orderItems}</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">{labels.product}</th>
                    <th className="px-4 py-3 text-center text-sm font-medium text-gray-700">{labels.quantity}</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">{labels.unitPrice}</th>
                    <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">{labels.total}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {order.order_items?.map((item: any) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 text-sm">{item.product_name}</td>
                      <td className="px-4 py-3 text-sm text-center">{item.quantity}</td>
                      <td className="px-4 py-3 text-sm text-right" dir="ltr">{formatPrice(item.unit_price)}</td>
                      <td className="px-4 py-3 text-sm font-medium text-right" dir="ltr">{formatPrice(item.total_price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Order Totals */}
            <div className="mt-6 border-t pt-4 space-y-2">
              <div className={`flex justify-between text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
                <span className="text-gray-600">{labels.subtotal}</span>
                <span className="font-medium" dir="ltr">{formatPrice(order.subtotal)}</span>
              </div>
              <div className={`flex justify-between text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
                <span className="text-gray-600">{labels.deliveryFee}</span>
                <span className="font-medium" dir="ltr">{formatPrice(order.delivery_fee || 0)}</span>
              </div>
              {order.discount_amount && order.discount_amount > 0 && (
                <div className={`flex justify-between text-sm text-green-600 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <span>{labels.discount}</span>
                  <span className="font-medium" dir="ltr">-{formatPrice(order.discount_amount)}</span>
                </div>
              )}
              <div className={`flex justify-between text-lg font-bold pt-2 border-t ${isRTL ? 'flex-row-reverse' : ''}`}>
                <span>{labels.grandTotal}</span>
                <span dir="ltr">{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notes' && (
        <OrderNotes
          orderId={order.id}
          tenantId={tenant.id}
          initialNotes={initialNotes}
          locale={locale}
          canEdit={canEdit}
        />
      )}

      {activeTab === 'refunds' && (
        <OrderRefunds
          order={order}
          tenantId={tenant.id}
          initialRefunds={initialRefunds}
          locale={locale}
          canEdit={canEdit}
        />
      )}

      {/* Print Invoice Modal */}
      {showPrint && (
        <PrintInvoice
          order={order}
          tenant={tenant}
          locale={locale}
          onClose={() => setShowPrint(false)}
        />
      )}
    </div>
  )
}
