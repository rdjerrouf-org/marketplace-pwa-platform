/**
 * Payment Settings Page
 * Store admin page for configuring Chargily payment integration
 */

import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { getChargilySettings } from '@/app/actions/payments'
import { PaymentSettingsForm } from '@/components/store-admin/PaymentSettingsForm'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function PaymentSettingsPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createServerClient()

  // Get current user
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect(`/stores/${slug}/auth/signin`)
  }

  // Get tenant
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id, name, name_ar, name_fr, slug')
    .eq('slug', slug)
    .single()

  if (!tenant) {
    redirect('/')
  }

  // Check if user is store admin
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${slug}`)
  }

  // Get current payment settings
  const settingsResult = await getChargilySettings(tenant.id)
  const currentSettings = settingsResult.success ? settingsResult.data : undefined

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Link
          href={`/stores/${slug}/admin`}
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>العودة إلى لوحة التحكم | Retour au tableau de bord</span>
        </Link>

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            إعدادات الدفع الإلكتروني
          </h1>
          <p className="mt-2 text-gray-600">
            Paramètres de paiement en ligne - {tenant.name_fr || tenant.name}
          </p>
        </div>

        {/* Payment Settings Form */}
        <PaymentSettingsForm tenantId={tenant.id} currentSettings={currentSettings} />

        {/* Information Section */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Benefits */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              مزايا الدفع الإلكتروني | Avantages
            </h3>
            <ul className="space-y-3 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>قبول بطاقات EDAHABIA و CIB | Accepter EDAHABIA & CIB</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>دفع آمن ومشفر | Paiement sécurisé et crypté</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>تحويل فوري للأموال | Transfert instantané des fonds</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>تتبع المدفوعات في الوقت الفعلي | Suivi des paiements en temps réel</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-600">✓</span>
                <span>بدون رسوم إضافية للعملاء | Sans frais supplémentaires pour les clients</span>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              الدعم | Support
            </h3>
            <div className="space-y-3 text-sm text-gray-700">
              <div>
                <p className="font-medium">Chargily Pay</p>
                <a
                  href="https://chargily.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  chargily.com
                </a>
              </div>
              <div>
                <p className="font-medium">Documentation API</p>
                <a
                  href="https://dev.chargily.com/pay-v2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  dev.chargily.com/pay-v2
                </a>
              </div>
              <div>
                <p className="font-medium">تسجيل حساب جديد | Créer un compte</p>
                <a
                  href="https://chargily.com/business/pay"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Inscription Chargily Business
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-yellow-900 mb-2">
            ملاحظة أمنية | Note de sécurité
          </h4>
          <p className="text-sm text-yellow-800">
            مفتاح API الخاص بك يُخزن بشكل مشفر في قاعدة البيانات. لا تشاركه مع أي شخص.
            <br />
            Votre clé API est stockée de manière cryptée dans la base de données. Ne la partagez jamais.
          </p>
        </div>
      </div>
    </div>
  )
}
