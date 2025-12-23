'use client'

import { useState } from 'react'
import {
  RefreshCcw,
  Plus,
  DollarSign,
  CheckCircle,
  Clock,
  XCircle,
  AlertCircle
} from 'lucide-react'
import {
  createRefund,
  updateRefundStatus,
  type OrderRefund
} from '@/app/actions/order-enhancements'

interface OrderRefundsProps {
  order: any
  tenantId: string
  initialRefunds: OrderRefund[]
  locale: 'fr' | 'ar'
  canEdit: boolean
}

export function OrderRefunds({
  order,
  tenantId,
  initialRefunds,
  locale,
  canEdit
}: OrderRefundsProps) {
  const isRTL = locale === 'ar'
  const [refunds, setRefunds] = useState<OrderRefund[]>(initialRefunds)
  const [showForm, setShowForm] = useState(false)
  const [refundType, setRefundType] = useState<'full' | 'partial'>('full')
  const [refundAmount, setRefundAmount] = useState(order.total)
  const [refundReason, setRefundReason] = useState('')
  const [refundNotes, setRefundNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Labels
  const labels = {
    title: locale === 'ar' ? 'المرتجعات' : 'Remboursements',
    noRefunds: locale === 'ar' ? 'لا توجد مرتجعات' : 'Aucun Remboursement',
    createRefund: locale === 'ar' ? 'إنشاء مرتجع' : 'Créer un Remboursement',
    refundType: locale === 'ar' ? 'نوع المرتجع' : 'Type de Remboursement',
    fullRefund: locale === 'ar' ? 'مرتجع كامل' : 'Remboursement Complet',
    partialRefund: locale === 'ar' ? 'مرتجع جزئي' : 'Remboursement Partiel',
    refundAmount: locale === 'ar' ? 'مبلغ المرتجع' : 'Montant à Rembourser',
    reason: locale === 'ar' ? 'السبب' : 'Raison',
    notes: locale === 'ar' ? 'ملاحظات' : 'Notes',
    submit: locale === 'ar' ? 'إنشاء' : 'Créer',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    status: locale === 'ar' ? 'الحالة' : 'Statut',
    amount: locale === 'ar' ? 'المبلغ' : 'Montant',
    createdAt: locale === 'ar' ? 'تاريخ الإنشاء' : 'Date de Création',
    processedAt: locale === 'ar' ? 'تاريخ المعالجة' : 'Date de Traitement',
    approve: locale === 'ar' ? 'موافقة' : 'Approuver',
    process: locale === 'ar' ? 'معالجة' : 'Traiter',
    reject: locale === 'ar' ? 'رفض' : 'Rejeter',
    pending: locale === 'ar' ? 'قيد الانتظار' : 'En Attente',
    approved: locale === 'ar' ? 'موافق عليه' : 'Approuvé',
    processed: locale === 'ar' ? 'تمت المعالجة' : 'Traité',
    rejected: locale === 'ar' ? 'مرفوض' : 'Rejeté',
    orderTotal: locale === 'ar' ? 'إجمالي الطلب' : 'Total Commande',
    maxRefund: locale === 'ar' ? 'الحد الأقصى للمرتجع' : 'Remboursement Maximum'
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
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Handle create refund
  const handleCreateRefund = async () => {
    if (!refundReason.trim()) {
      alert(locale === 'ar' ? 'الرجاء إدخال سبب المرتجع' : 'Veuillez entrer une raison')
      return
    }

    if (refundAmount <= 0 || refundAmount > order.total) {
      alert(locale === 'ar' ? 'مبلغ المرتجع غير صالح' : 'Montant de remboursement invalide')
      return
    }

    setIsSubmitting(true)
    try {
      const { data, error } = await createRefund(order.id, tenantId, {
        refund_amount: refundAmount,
        refund_reason: refundReason,
        refund_type: refundType,
        notes: refundNotes || undefined
      })

      if (error) {
        alert(error)
        return
      }

      if (data) {
        setRefunds([data, ...refunds])
        setShowForm(false)
        setRefundReason('')
        setRefundNotes('')
        setRefundAmount(order.total)
        setRefundType('full')
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create refund')
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle status update
  const handleUpdateStatus = async (
    refundId: string,
    newStatus: 'approved' | 'processed' | 'rejected'
  ) => {
    try {
      const { data, error } = await updateRefundStatus(refundId, tenantId, newStatus)

      if (error) {
        alert(error)
        return
      }

      if (data) {
        setRefunds(refunds.map(r => r.id === refundId ? data : r))
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update status')
    }
  }

  // Get status color
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-blue-100 text-blue-800',
      processed: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800'
    }
    return colors[status] || 'bg-gray-100 text-gray-800'
  }

  // Get status icon
  const getStatusIcon = (status: string) => {
    const icons: Record<string, any> = {
      pending: Clock,
      approved: CheckCircle,
      processed: CheckCircle,
      rejected: XCircle
    }
    const Icon = icons[status] || AlertCircle
    return <Icon className="w-4 h-4" />
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className={`flex items-center justify-between mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <h2 className="text-xl font-bold flex items-center gap-2">
          <RefreshCcw className="w-6 h-6 text-blue-600" />
          {labels.title}
        </h2>
        {canEdit && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className={`flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
          >
            <Plus className="w-5 h-5" />
            <span>{labels.createRefund}</span>
          </button>
        )}
      </div>

      {/* Create Refund Form */}
      {showForm && (
        <div className="mb-6 border rounded-lg p-4 bg-gray-50">
          <div className="space-y-4">
            {/* Refund Type */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.refundType}
              </label>
              <div className={`flex gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <label className={`flex items-center gap-2 cursor-pointer ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <input
                    type="radio"
                    checked={refundType === 'full'}
                    onChange={() => {
                      setRefundType('full')
                      setRefundAmount(order.total)
                    }}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm">{labels.fullRefund}</span>
                </label>
                <label className={`flex items-center gap-2 cursor-pointer ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <input
                    type="radio"
                    checked={refundType === 'partial'}
                    onChange={() => setRefundType('partial')}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm">{labels.partialRefund}</span>
                </label>
              </div>
            </div>

            {/* Refund Amount */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.refundAmount}
              </label>
              <input
                type="number"
                value={refundAmount}
                onChange={(e) => setRefundAmount(parseInt(e.target.value) || 0)}
                disabled={refundType === 'full'}
                max={order.total}
                min={0}
                className="w-full px-3 py-2 border border-gray-300 rounded-md disabled:bg-gray-100"
                dir="ltr"
              />
              <p className="text-sm text-gray-600 mt-1" dir="ltr">
                {labels.maxRefund}: {formatPrice(order.total)}
              </p>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.reason} *
              </label>
              <textarea
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none"
                rows={3}
                dir={isRTL ? 'rtl' : 'ltr'}
                required
              />
            </div>

            {/* Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {labels.notes}
              </label>
              <textarea
                value={refundNotes}
                onChange={(e) => setRefundNotes(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none"
                rows={2}
                dir={isRTL ? 'rtl' : 'ltr'}
              />
            </div>

            {/* Actions */}
            <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <button
                onClick={handleCreateRefund}
                disabled={isSubmitting || !refundReason.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {labels.submit}
              </button>
              <button
                onClick={() => {
                  setShowForm(false)
                  setRefundReason('')
                  setRefundNotes('')
                  setRefundAmount(order.total)
                  setRefundType('full')
                }}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
              >
                {labels.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Refunds List */}
      {refunds.length === 0 ? (
        <div className="text-center py-12">
          <RefreshCcw className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-600">{labels.noRefunds}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {refunds.map((refund) => (
            <div key={refund.id} className="border rounded-lg p-4">
              <div className={`flex items-start justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className="flex-1">
                  {/* Status and Amount */}
                  <div className={`flex items-center gap-3 mb-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(refund.status)}`}>
                      {getStatusIcon(refund.status)}
                      {labels[refund.status as keyof typeof labels]}
                    </span>
                    <span className="text-lg font-bold" dir="ltr">{formatPrice(refund.refund_amount)}</span>
                    <span className={`text-sm px-2 py-1 rounded ${refund.refund_type === 'full' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'}`}>
                      {refund.refund_type === 'full' ? labels.fullRefund : labels.partialRefund}
                    </span>
                  </div>

                  {/* Reason */}
                  <p className="text-gray-900 mb-2" dir={isRTL ? 'rtl' : 'ltr'}>
                    <span className="font-medium">{labels.reason}:</span> {refund.refund_reason}
                  </p>

                  {/* Notes */}
                  {refund.notes && (
                    <p className="text-gray-600 text-sm mb-2" dir={isRTL ? 'rtl' : 'ltr'}>
                      <span className="font-medium">{labels.notes}:</span> {refund.notes}
                    </p>
                  )}

                  {/* Dates */}
                  <div className={`flex items-center gap-4 text-sm text-gray-600 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <span>{labels.createdAt}: {formatDate(refund.created_at)}</span>
                    {refund.processed_at && (
                      <>
                        <span>•</span>
                        <span>{labels.processedAt}: {formatDate(refund.processed_at)}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {canEdit && refund.status === 'pending' && (
                  <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <button
                      onClick={() => handleUpdateStatus(refund.id, 'approved')}
                      className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                      title={labels.approve}
                    >
                      {labels.approve}
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(refund.id, 'processed')}
                      className="px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                      title={labels.process}
                    >
                      {labels.process}
                    </button>
                    <button
                      onClick={() => handleUpdateStatus(refund.id, 'rejected')}
                      className="px-3 py-1 bg-red-600 text-white rounded-md hover:bg-red-700 text-sm"
                      title={labels.reject}
                    >
                      {labels.reject}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
