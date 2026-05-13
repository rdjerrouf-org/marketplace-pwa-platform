'use client'

import { useEffect } from 'react'
import { X, Printer, Store, Phone, Mail, MapPin, Calendar } from 'lucide-react'
import type { Database } from '@/lib/supabase/types'

type DbTenant = Database['public']['Tables']['tenants']['Row']

interface PrintInvoiceProps {
  order: any
  tenant: DbTenant
  locale: 'fr' | 'ar'
  onClose: () => void
}

export function PrintInvoice({ order, tenant, locale, onClose }: PrintInvoiceProps) {
  const isRTL = locale === 'ar'

  // Labels
  const labels = {
    invoice: locale === 'ar' ? 'فاتورة' : 'Facture',
    orderNumber: locale === 'ar' ? 'رقم الطلب' : 'N° Commande',
    date: locale === 'ar' ? 'التاريخ' : 'Date',
    billTo: locale === 'ar' ? 'العميل' : 'Facturé à',
    shipTo: locale === 'ar' ? 'عنوان التوصيل' : 'Livraison à',
    item: locale === 'ar' ? 'المنتج' : 'Article',
    quantity: locale === 'ar' ? 'الكمية' : 'Qté',
    price: locale === 'ar' ? 'السعر' : 'Prix',
    total: locale === 'ar' ? 'المجموع' : 'Total',
    subtotal: locale === 'ar' ? 'المجموع الفرعي' : 'Sous-total',
    delivery: locale === 'ar' ? 'التوصيل' : 'Livraison',
    discount: locale === 'ar' ? 'الخصم' : 'Réduction',
    grandTotal: locale === 'ar' ? 'المجموع الإجمالي' : 'Total Général',
    paymentStatus: locale === 'ar' ? 'حالة الدفع' : 'Statut Paiement',
    paid: locale === 'ar' ? 'مدفوع' : 'Payé',
    unpaid: locale === 'ar' ? 'غير مدفوع' : 'Non Payé',
    print: locale === 'ar' ? 'طباعة' : 'Imprimer',
    close: locale === 'ar' ? 'إغلاق' : 'Fermer',
    thankYou: locale === 'ar' ? 'شكراً لك!' : 'Merci!',
    footer: locale === 'ar'
      ? 'تم إنشاء هذه الفاتورة إلكترونياً'
      : 'Cette facture a été générée électroniquement'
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
      day: 'numeric'
    })
  }

  // Handle print
  const handlePrint = () => {
    window.print()
  }

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [])

  return (
    <>
      {/* Modal Overlay */}
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          {/* Modal Header - Hidden when printing */}
          <div className="flex items-center justify-between p-4 border-b print:hidden">
            <h2 className="text-xl font-bold">{labels.invoice}</h2>
            <div className="flex gap-2">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Printer className="w-5 h-5" />
                <span>{labels.print}</span>
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Invoice Content */}
          <div className={`p-8 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
            {/* Store Header */}
            <div className={`flex items-start justify-between mb-8 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <div>
                <div className={`flex items-center gap-3 mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <div
                    className="w-12 h-12 rounded flex items-center justify-center"
                    style={{ backgroundColor: tenant.primary_color ?? '#16a34a' }}
                  >
                    <Store className="w-6 h-6 text-white" />
                  </div>
                  <h1 className="text-2xl font-bold" style={{ color: tenant.primary_color ?? '#16a34a' }}>
                    {locale === 'ar' ? (tenant.name_ar || tenant.name) : (tenant.name_fr || tenant.name)}
                  </h1>
                </div>
                {tenant.address && (
                  <p className="text-sm text-gray-600 flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    {tenant.address}
                  </p>
                )}
                {tenant.contact_phone && (
                  <p className="text-sm text-gray-600 flex items-center gap-2" dir="ltr">
                    <Phone className="w-4 h-4" />
                    {tenant.contact_phone}
                  </p>
                )}
                {tenant.contact_email && (
                  <p className="text-sm text-gray-600 flex items-center gap-2" dir="ltr">
                    <Mail className="w-4 h-4" />
                    {tenant.contact_email}
                  </p>
                )}
              </div>
              <div className="text-right">
                <h2 className="text-3xl font-bold mb-2" style={{ color: tenant.primary_color ?? '#16a34a' }}>
                  {labels.invoice}
                </h2>
                <p className="text-sm text-gray-600">{order.order_number}</p>
              </div>
            </div>

            {/* Order Info */}
            <div className={`grid grid-cols-2 gap-8 mb-8 ${isRTL ? 'text-right' : 'text-left'}`}>
              <div>
                <h3 className="font-bold mb-2">{labels.billTo}:</h3>
                <p className="font-medium">{order.customer_name}</p>
                <p className="text-sm text-gray-600" dir="ltr">{order.customer_phone}</p>
                {order.customer_email && (
                  <p className="text-sm text-gray-600" dir="ltr">{order.customer_email}</p>
                )}
              </div>
              <div>
                <div className="mb-4">
                  <h3 className="font-bold mb-2">{labels.shipTo}:</h3>
                  <p className="text-sm">{order.delivery_address}</p>
                  {order.wilaya && (
                    <p className="text-sm text-gray-600">
                      {order.wilaya} {order.commune && `- ${order.commune}`}
                    </p>
                  )}
                </div>
                <div>
                  <p className="text-sm flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    <span className="font-medium">{labels.date}:</span> {formatDate(order.created_at)}
                  </p>
                  <p className="text-sm mt-1">
                    <span className="font-medium">{labels.paymentStatus}:</span>{' '}
                    <span className={order.payment_status === 'paid' ? 'text-green-600' : 'text-red-600'}>
                      {order.payment_status === 'paid' ? labels.paid : labels.unpaid}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full mb-8 border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-300">
                  <th className={`py-2 ${isRTL ? 'text-right' : 'text-left'} font-bold`}>
                    {labels.item}
                  </th>
                  <th className="py-2 text-center font-bold">{labels.quantity}</th>
                  <th className="py-2 text-right font-bold" dir="ltr">{labels.price}</th>
                  <th className="py-2 text-right font-bold" dir="ltr">{labels.total}</th>
                </tr>
              </thead>
              <tbody>
                {order.order_items?.map((item: any, index: number) => (
                  <tr key={item.id} className="border-b border-gray-200">
                    <td className={`py-3 ${isRTL ? 'text-right' : 'text-left'}`}>
                      {item.product_name}
                    </td>
                    <td className="py-3 text-center">{item.quantity}</td>
                    <td className="py-3 text-right" dir="ltr">{formatPrice(item.unit_price)}</td>
                    <td className="py-3 text-right font-medium" dir="ltr">
                      {formatPrice(item.total_price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className={`flex justify-end ${isRTL ? 'flex-row-reverse' : ''}`}>
              <div className="w-64 space-y-2">
                <div className={`flex justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <span className="text-gray-600">{labels.subtotal}:</span>
                  <span className="font-medium" dir="ltr">{formatPrice(order.subtotal)}</span>
                </div>
                <div className={`flex justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <span className="text-gray-600">{labels.delivery}:</span>
                  <span className="font-medium" dir="ltr">{formatPrice(order.delivery_fee || 0)}</span>
                </div>
                {order.discount_amount && order.discount_amount > 0 && (
                  <div className={`flex justify-between text-green-600 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <span>{labels.discount}:</span>
                    <span className="font-medium" dir="ltr">-{formatPrice(order.discount_amount)}</span>
                  </div>
                )}
                <div className={`flex justify-between text-lg font-bold pt-2 border-t-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <span>{labels.grandTotal}:</span>
                  <span dir="ltr">{formatPrice(order.total)}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-12 pt-8 border-t text-center">
              <p className="text-2xl font-bold mb-2" style={{ color: tenant.primary_color ?? '#16a34a' }}>
                {labels.thankYou}
              </p>
              <p className="text-sm text-gray-600">{labels.footer}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:hidden {
            display: none !important;
          }
          .fixed {
            position: static !important;
          }
          .fixed > div {
            max-height: none !important;
            overflow: visible !important;
          }
          .bg-black {
            background-color: white !important;
          }
          .shadow-xl {
            box-shadow: none !important;
          }
        }
      `}</style>
    </>
  )
}
