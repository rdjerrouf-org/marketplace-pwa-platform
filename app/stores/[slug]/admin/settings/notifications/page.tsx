'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  sendTestNotification,
  type NotificationPreferences
} from '@/app/actions/notifications'
import {
  Bell,
  Mail,
  MessageSquare,
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  Loader2,
  Check,
  X
} from 'lucide-react'

interface NotificationsPageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ locale?: string }>
}

export default function NotificationsPage({ params, searchParams }: NotificationsPageProps) {
  const router = useRouter()
  const supabase = createClient()

  const [slug, setSlug] = useState<string>('')
  const [locale, setLocale] = useState<string>('ar')
  const [tenantId, setTenantId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null)
  const [testingEmail, setTestingEmail] = useState(false)
  const [testingSMS, setTestingSMS] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)

  // Resolve params
  useEffect(() => {
    Promise.all([params, searchParams]).then(([p, sp]) => {
      setSlug(p.slug)
      setLocale(sp.locale || 'ar')
    })
  }, [params, searchParams])

  // Initialize
  useEffect(() => {
    if (!slug) return

    const initialize = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
          router.push(`/stores/${slug}/auth/signin`)
          return
        }

        const { data: tenant } = await supabase
          .from('tenants')
          .select('id')
          .eq('slug', slug)
          .single()

        if (!tenant) throw new Error('Store not found')

        setTenantId(tenant.id)

        // Get preferences
        const { data: prefs, error } = await getNotificationPreferences(tenant.id)
        if (error) throw new Error(error)

        setPreferences(prefs)
      } catch (err) {
        console.error('Error initializing:', err)
      } finally {
        setLoading(false)
      }
    }

    initialize()
  }, [slug, router, supabase])

  const isRTL = locale === 'ar'

  const labels = {
    title: locale === 'ar' ? 'إعدادات الإشعارات' : 'Paramètres de Notification',
    description: locale === 'ar'
      ? 'قم بتكوين إشعارات البريد الإلكتروني والرسائل النصية القصيرة للطلبات والمخزون والتحديثات'
      : 'Configurez les notifications par e-mail et SMS pour les commandes, l\'inventaire et les mises à jour',

    // Email
    emailSection: locale === 'ar' ? 'إشعارات البريد الإلكتروني' : 'Notifications par E-mail',
    emailEnabled: locale === 'ar' ? 'تفعيل البريد الإلكتروني' : 'Activer les E-mails',
    emailAddress: locale === 'ar' ? 'عنوان البريد الإلكتروني' : 'Adresse E-mail',

    // Order notifications
    orderSection: locale === 'ar' ? 'إشعارات الطلبات' : 'Notifications de Commande',
    notifyNewOrder: locale === 'ar' ? 'طلب جديد' : 'Nouvelle Commande',
    notifyOrderStatus: locale === 'ar' ? 'تغيير حالة الطلب' : 'Changement de Statut',
    notifyOrderCancel: locale === 'ar' ? 'إلغاء الطلب' : 'Annulation',
    notifyPayment: locale === 'ar' ? 'استلام الدفع' : 'Paiement Reçu',

    // Inventory
    inventorySection: locale === 'ar' ? 'إشعارات المخزون' : 'Notifications d\'Inventaire',
    notifyLowStock: locale === 'ar' ? 'مخزون منخفض' : 'Stock Faible',
    lowStockThreshold: locale === 'ar' ? 'حد المخزون المنخفض' : 'Seuil de Stock Faible',
    notifyOutOfStock: locale === 'ar' ? 'نفاذ المخزون' : 'Rupture de Stock',

    // Customer
    customerSection: locale === 'ar' ? 'إشعارات العملاء' : 'Notifications Client',
    notifyNewCustomer: locale === 'ar' ? 'عميل جديد' : 'Nouveau Client',
    notifyReview: locale === 'ar' ? 'مراجعة جديدة' : 'Nouvel Avis',

    // Financial
    financialSection: locale === 'ar' ? 'التقارير المالية' : 'Rapports Financiers',
    dailySummary: locale === 'ar' ? 'ملخص يومي' : 'Résumé Quotidien',
    weeklySummary: locale === 'ar' ? 'ملخص أسبوعي' : 'Résumé Hebdomadaire',
    monthlySummary: locale === 'ar' ? 'ملخص شهري' : 'Résumé Mensuel',
    summaryTime: locale === 'ar' ? 'وقت الإرسال' : 'Heure d\'Envoi',

    // SMS
    smsSection: locale === 'ar' ? 'إشعارات الرسائل النصية (SMS)' : 'Notifications SMS',
    smsEnabled: locale === 'ar' ? 'تفعيل SMS' : 'Activer SMS',
    smsPhone: locale === 'ar' ? 'رقم الهاتف' : 'Numéro de Téléphone',
    smsProvider: locale === 'ar' ? 'المشغل' : 'Opérateur',
    smsNewOrder: locale === 'ar' ? 'طلبات جديدة' : 'Nouvelles Commandes',
    smsUrgent: locale === 'ar' ? 'طلبات عاجلة' : 'Commandes Urgentes',

    // General
    language: locale === 'ar' ? 'لغة الإشعارات' : 'Langue des Notifications',
    timezone: locale === 'ar' ? 'المنطقة الزمنية' : 'Fuseau Horaire',

    // Actions
    save: locale === 'ar' ? 'حفظ الإعدادات' : 'Enregistrer',
    testEmail: locale === 'ar' ? 'اختبار البريد' : 'Tester E-mail',
    testSMS: locale === 'ar' ? 'اختبار SMS' : 'Tester SMS',
    testing: locale === 'ar' ? 'جاري الاختبار...' : 'Test en cours...',
    saving: locale === 'ar' ? 'جاري الحفظ...' : 'Enregistrement...',
    saved: locale === 'ar' ? 'تم الحفظ!' : 'Enregistré!',
    testSuccess: locale === 'ar' ? 'تم الإرسال بنجاح!' : 'Envoyé avec succès!',
    testFailed: locale === 'ar' ? 'فشل الإرسال' : 'Échec de l\'envoi'
  }

  const handleSave = async () => {
    if (!preferences || !tenantId) return

    setSaving(true)
    try {
      const { error } = await updateNotificationPreferences(tenantId, preferences as Parameters<typeof updateNotificationPreferences>[1])
      if (error) throw new Error(error)

      setTestResult({ success: true, message: labels.saved })
      setTimeout(() => setTestResult(null), 3000)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleTestEmail = async () => {
    if (!tenantId) return

    setTestingEmail(true)
    try {
      const { success, error } = await sendTestNotification(tenantId, 'email')
      setTestResult({
        success,
        message: success ? labels.testSuccess : (error || labels.testFailed)
      })
      setTimeout(() => setTestResult(null), 5000)
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof Error ? err.message : labels.testFailed
      })
    } finally {
      setTestingEmail(false)
    }
  }

  const handleTestSMS = async () => {
    if (!tenantId) return

    setTestingSMS(true)
    try {
      const { success, error } = await sendTestNotification(tenantId, 'sms')
      setTestResult({
        success,
        message: success ? labels.testSuccess : (error || labels.testFailed)
      })
      setTimeout(() => setTestResult(null), 5000)
    } catch (err) {
      setTestResult({
        success: false,
        message: err instanceof Error ? err.message : labels.testFailed
      })
    } finally {
      setTestingSMS(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-12 h-12 animate-spin text-blue-600" />
      </div>
    )
  }

  if (!preferences) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <p>{locale === 'ar' ? 'فشل تحميل الإعدادات' : 'Échec du chargement des paramètres'}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`max-w-4xl mx-auto p-8 ${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Bell className="w-8 h-8 text-blue-600" />
          {labels.title}
        </h1>
        <p className="text-gray-600 mt-2">{labels.description}</p>
      </div>

      {/* Test Result */}
      {testResult && (
        <div className={`mb-6 p-4 rounded-lg ${testResult.success ? 'bg-green-50 border border-green-200 text-green-800' : 'bg-red-50 border border-red-200 text-red-800'}`}>
          <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            {testResult.success ? (
              <Check className="w-5 h-5" />
            ) : (
              <X className="w-5 h-5" />
            )}
            <span>{testResult.message}</span>
          </div>
        </div>
      )}

      <div className="space-y-8">
        {/* Email Notifications */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Mail className="w-6 h-6 text-blue-600" />
            {labels.emailSection}
          </h2>

          <div className="space-y-4">
            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label className="font-medium">{labels.emailEnabled}</label>
              <input
                type="checkbox"
                checked={preferences.email_enabled}
                onChange={(e) => setPreferences({ ...preferences, email_enabled: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded"
              />
            </div>

            <div>
              <label className="block font-medium mb-2">{labels.emailAddress}</label>
              <input
                type="email"
                value={preferences.email_address || ''}
                onChange={(e) => setPreferences({ ...preferences, email_address: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                dir="ltr"
              />
            </div>

            <button
              onClick={handleTestEmail}
              disabled={!preferences.email_enabled || !preferences.email_address || testingEmail}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {testingEmail ? labels.testing : labels.testEmail}
            </button>
          </div>
        </div>

        {/* Order Notifications */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-blue-600" />
            {labels.orderSection}
          </h2>

          <div className="space-y-3">
            {[
              { key: 'notify_new_order', label: labels.notifyNewOrder },
              { key: 'notify_order_status_change', label: labels.notifyOrderStatus },
              { key: 'notify_order_cancellation', label: labels.notifyOrderCancel },
              { key: 'notify_payment_received', label: labels.notifyPayment }
            ].map((item) => (
              <div key={item.key} className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                <label>{item.label}</label>
                <input
                  type="checkbox"
                  checked={preferences[item.key as keyof NotificationPreferences] as boolean}
                  onChange={(e) => setPreferences({ ...preferences, [item.key]: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Inventory Notifications */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-600" />
            {labels.inventorySection}
          </h2>

          <div className="space-y-4">
            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label>{labels.notifyLowStock}</label>
              <input
                type="checkbox"
                checked={preferences.notify_low_stock}
                onChange={(e) => setPreferences({ ...preferences, notify_low_stock: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded"
              />
            </div>

            <div>
              <label className="block font-medium mb-2">{labels.lowStockThreshold}</label>
              <input
                type="number"
                value={preferences.low_stock_threshold}
                onChange={(e) => setPreferences({ ...preferences, low_stock_threshold: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                min="0"
              />
            </div>

            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label>{labels.notifyOutOfStock}</label>
              <input
                type="checkbox"
                checked={preferences.notify_out_of_stock}
                onChange={(e) => setPreferences({ ...preferences, notify_out_of_stock: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded"
              />
            </div>
          </div>
        </div>

        {/* Customer Notifications */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            {labels.customerSection}
          </h2>

          <div className="space-y-3">
            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label>{labels.notifyNewCustomer}</label>
              <input
                type="checkbox"
                checked={preferences.notify_new_customer}
                onChange={(e) => setPreferences({ ...preferences, notify_new_customer: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded"
              />
            </div>

            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label>{labels.notifyReview}</label>
              <input
                type="checkbox"
                checked={preferences.notify_customer_review}
                onChange={(e) => setPreferences({ ...preferences, notify_customer_review: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded"
              />
            </div>
          </div>
        </div>

        {/* Financial Reports */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-blue-600" />
            {labels.financialSection}
          </h2>

          <div className="space-y-4">
            {[
              { key: 'notify_daily_sales_summary', label: labels.dailySummary },
              { key: 'notify_weekly_sales_summary', label: labels.weeklySummary },
              { key: 'notify_monthly_sales_summary', label: labels.monthlySummary }
            ].map((item) => (
              <div key={item.key} className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                <label>{item.label}</label>
                <input
                  type="checkbox"
                  checked={preferences[item.key as keyof NotificationPreferences] as boolean}
                  onChange={(e) => setPreferences({ ...preferences, [item.key]: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded"
                />
              </div>
            ))}

            <div>
              <label className="block font-medium mb-2">{labels.summaryTime}</label>
              <input
                type="time"
                value={preferences.daily_summary_time || '18:00:00'}
                onChange={(e) => setPreferences({ ...preferences, daily_summary_time: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* SMS Notifications */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-blue-600" />
            {labels.smsSection}
          </h2>

          <div className="space-y-4">
            <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
              <label className="font-medium">{labels.smsEnabled}</label>
              <input
                type="checkbox"
                checked={preferences.sms_enabled}
                onChange={(e) => setPreferences({ ...preferences, sms_enabled: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded"
              />
            </div>

            <div>
              <label className="block font-medium mb-2">{labels.smsPhone}</label>
              <input
                type="tel"
                value={preferences.sms_phone || ''}
                onChange={(e) => setPreferences({ ...preferences, sms_phone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder="+213 XXX XX XX XX"
                dir="ltr"
              />
            </div>

            <div>
              <label className="block font-medium mb-2">{labels.smsProvider}</label>
              <select
                value={preferences.sms_provider || 'mobilis'}
                onChange={(e) => setPreferences({ ...preferences, sms_provider: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              >
                <option value="mobilis">Mobilis</option>
                <option value="djezzy">Djezzy</option>
                <option value="ooredoo">Ooredoo</option>
              </select>
            </div>

            <div className="space-y-3">
              <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                <label>{labels.smsNewOrder}</label>
                <input
                  type="checkbox"
                  checked={preferences.sms_notify_new_order}
                  onChange={(e) => setPreferences({ ...preferences, sms_notify_new_order: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded"
                />
              </div>

              <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                <label>{labels.smsUrgent}</label>
                <input
                  type="checkbox"
                  checked={preferences.sms_notify_urgent_orders}
                  onChange={(e) => setPreferences({ ...preferences, sms_notify_urgent_orders: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded"
                />
              </div>
            </div>

            <button
              onClick={handleTestSMS}
              disabled={!preferences.sms_enabled || !preferences.sms_phone || testingSMS}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {testingSMS ? labels.testing : labels.testSMS}
            </button>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {saving ? labels.saving : labels.save}
          </button>
        </div>
      </div>
    </div>
  )
}
