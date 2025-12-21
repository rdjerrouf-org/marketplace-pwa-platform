'use client'

/**
 * Payment Settings Form Component
 * Allows store admins to configure Chargily payment integration
 */

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { saveChargilySettings, testChargilyConnectionAction } from '@/app/actions/payments'
import { CreditCard, CheckCircle, XCircle, Loader2 } from 'lucide-react'

interface PaymentSettingsFormProps {
  tenantId: string
  currentSettings?: {
    enabled: boolean
    mode: 'test' | 'live'
    accountEmail: string
    configuredAt?: string
    lastTestAt?: string
  }
}

export function PaymentSettingsForm({ tenantId, currentSettings }: PaymentSettingsFormProps) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [isTesting, setIsTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; error?: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    apiSecretKey: '',
    mode: currentSettings?.mode || ('test' as 'test' | 'live'),
    accountEmail: currentSettings?.accountEmail || '',
  })

  const handleTestConnection = async () => {
    if (!formData.apiSecretKey) {
      setError('Please enter your API key first')
      return
    }

    setIsTesting(true)
    setTestResult(null)
    setError(null)

    try {
      const result = await testChargilyConnectionAction({
        apiSecretKey: formData.apiSecretKey,
        mode: formData.mode,
      })

      setTestResult(result)
    } catch (err) {
      setTestResult({ success: false, error: 'Connection test failed' })
    } finally {
      setIsTesting(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const result = await saveChargilySettings({
        tenantId,
        apiSecretKey: formData.apiSecretKey,
        mode: formData.mode,
        accountEmail: formData.accountEmail,
      })

      if (result.success) {
        setSuccess(result.message || 'Payment settings saved successfully!')
        router.refresh()
      } else {
        setError(result.error || 'Failed to save settings')
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <CreditCard className="w-6 h-6 text-blue-600" />
          <div>
            <h2 className="text-xl font-semibold text-gray-900">إعدادات الدفع | Paramètres de paiement</h2>
            <p className="text-sm text-gray-600">Chargily Pay - EDAHABIA & CIB</p>
          </div>
        </div>

        {/* Current Status */}
        {currentSettings?.enabled && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                الدفع الإلكتروني مفعّل | Paiement en ligne activé
              </span>
            </div>
            <p className="mt-2 text-sm text-green-700">
              Mode: <span className="font-semibold">{currentSettings.mode}</span>
            </p>
            {currentSettings.lastTestAt && (
              <p className="text-xs text-green-600 mt-1">
                Dernière vérification: {new Date(currentSettings.lastTestAt).toLocaleDateString('fr-FR')}
              </p>
            )}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-600" />
              <span className="text-sm font-medium text-red-800">{error}</span>
            </div>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-green-800">{success}</span>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Mode Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الوضع | Mode
            </label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormData({ ...formData, mode: 'test' })}
                className={`p-4 border-2 rounded-lg transition-all ${
                  formData.mode === 'test'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="text-sm font-semibold">Test Mode</div>
                <div className="text-xs text-gray-600 mt-1">للتجربة والاختبار</div>
              </button>
              <button
                type="button"
                onClick={() => setFormData({ ...formData, mode: 'live' })}
                className={`p-4 border-2 rounded-lg transition-all ${
                  formData.mode === 'live'
                    ? 'border-green-600 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <div className="text-sm font-semibold">Live Mode</div>
                <div className="text-xs text-gray-600 mt-1">للعمل الفعلي</div>
              </button>
            </div>
          </div>

          {/* API Secret Key */}
          <div>
            <label htmlFor="apiKey" className="block text-sm font-medium text-gray-700 mb-2">
              مفتاح API السري | Clé API secrète *
            </label>
            <input
              type="password"
              id="apiKey"
              value={formData.apiSecretKey}
              onChange={(e) => setFormData({ ...formData, apiSecretKey: e.target.value })}
              placeholder={`${formData.mode}_sk_xxxxxxxxxxxxxxxxxx`}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
            <p className="mt-1 text-xs text-gray-500">
              احصل عليه من لوحة التحكم Chargily | Obtenir depuis le tableau de bord Chargily
            </p>
          </div>

          {/* Account Email */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
              البريد الإلكتروني للحساب | Email du compte *
            </label>
            <input
              type="email"
              id="email"
              value={formData.accountEmail}
              onChange={(e) => setFormData({ ...formData, accountEmail: e.target.value })}
              placeholder="store@example.com"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          {/* Test Connection Button */}
          <div>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting || !formData.apiSecretKey}
              className="w-full px-4 py-2 bg-gray-100 text-gray-800 font-medium rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  اختبار الاتصال... | Test de connexion...
                </>
              ) : (
                'اختبار الاتصال | Tester la connexion'
              )}
            </button>

            {/* Test Result */}
            {testResult && (
              <div className={`mt-3 p-3 rounded-lg ${testResult.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
                <div className="flex items-center gap-2">
                  {testResult.success ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <span className="text-sm font-medium">
                    {testResult.success
                      ? 'الاتصال ناجح! | Connexion réussie!'
                      : `فشل الاتصال | Échec: ${testResult.error}`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Save Button */}
          <div className="flex gap-4">
            <button
              type="submit"
              disabled={isLoading || !formData.apiSecretKey || !formData.accountEmail}
              className="flex-1 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  حفظ... | Enregistrement...
                </>
              ) : (
                'حفظ الإعدادات | Enregistrer les paramètres'
              )}
            </button>
          </div>
        </form>

        {/* Help Text */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="text-sm font-semibold text-blue-900 mb-2">
            كيفية الحصول على مفتاح API | Comment obtenir une clé API
          </h3>
          <ol className="text-sm text-blue-800 space-y-1 list-decimal list-inside">
            <li>سجل الدخول إلى حسابك في Chargily Pay</li>
            <li>Connectez-vous à votre compte Chargily Pay</li>
            <li>انتقل إلى الإعدادات → API Keys</li>
            <li>Accédez à Paramètres → Clés API</li>
            <li>انسخ مفتاح API السري | Copiez la clé API secrète</li>
          </ol>
        </div>
      </div>
    </div>
  )
}
