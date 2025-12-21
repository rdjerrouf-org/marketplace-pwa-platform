'use client'

import { useState } from 'react'
import { signIn } from '@/app/actions/auth'

interface SignInFormProps {
  tenantSlug: string
  locale: 'fr' | 'ar'
  redirectTo?: string
}

export function SignInForm({ tenantSlug, locale, redirectTo }: SignInFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (formData: FormData) => {
    console.log('🔵 SignInForm: Starting login...')
    setIsLoading(true)
    setError(null)

    // Add tenant and redirect info to form data
    formData.append('tenantSlug', tenantSlug)
    if (redirectTo) {
      formData.append('redirectTo', redirectTo)
    }

    console.log('🔵 SignInForm: Tenant slug:', tenantSlug)
    console.log('🔵 SignInForm: Email:', formData.get('email'))
    console.log('🔵 SignInForm: Redirect to:', redirectTo || 'default store page')

    try {
      console.log('🔵 SignInForm: Calling signIn action...')
      const result = await signIn(formData)

      console.log('🔵 SignInForm: Result received:', result)

      // If we get a result, check for errors
      // If successful, the redirect will happen and we won't reach this line
      if (result?.success === false) {
        console.error('🔴 SignInForm: Login failed:', result.error)
        const errorMessage = result.error || 'Une erreur est survenue'
        setError(errorMessage)
        setIsLoading(false)
      } else {
        console.log('🟢 SignInForm: Login successful, redirect should happen')
      }
      // If result is undefined or success is true, the redirect is happening
    } catch (err) {
      // Check if this is a Next.js redirect (which is expected behavior)
      if (err && typeof err === 'object' && 'digest' in err && typeof err.digest === 'string' && err.digest.startsWith('NEXT_REDIRECT')) {
        console.log('🟢 SignInForm: Redirect detected (login successful!)')
        // Don't set error or stop loading - the redirect is happening
        return
      }

      // Only catch actual errors, not Next.js redirects
      console.error('🔴 SignInForm: Caught error:', err)
      console.error('🔴 SignInForm: Error type:', typeof err)
      console.error('🔴 SignInForm: Error details:', JSON.stringify(err, null, 2))
      setError(`Une erreur est survenue: ${err instanceof Error ? err.message : String(err)}`)
      setIsLoading(false)
    }
  }

  const isRTL = locale === 'ar'

  return (
    <form action={handleSubmit} className="space-y-4">
      {error && (
        <div className="bg-red-50 border-2 border-red-400 text-red-800 px-4 py-3 rounded-lg text-sm font-medium shadow-md">
          <div className="flex items-start">
            <span className="text-red-600 mr-2 text-lg">⚠️</span>
            <div className="flex-1">
              <p className="font-semibold mb-1">Erreur de connexion</p>
              <p className="text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="email"
          className={`block text-sm font-medium text-gray-700 ${isRTL ? 'text-right' : 'text-left'}`}
        >
          {locale === 'ar' ? 'البريد الإلكتروني' : 'Adresse e-mail'}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          disabled={isLoading}
          className={`w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 disabled:opacity-50 text-gray-900 ${
            isRTL ? 'text-right' : 'text-left'
          }`}
          placeholder={locale === 'ar' ? 'أدخل بريدك الإلكتروني' : 'Entrez votre e-mail'}
          dir={isRTL ? 'rtl' : 'ltr'}
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="password"
          className={`block text-sm font-medium text-gray-700 ${isRTL ? 'text-right' : 'text-left'}`}
        >
          {locale === 'ar' ? 'كلمة المرور' : 'Mot de passe'}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          disabled={isLoading}
          className={`w-full px-4 py-3 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 disabled:opacity-50 text-gray-900 ${
            isRTL ? 'text-right' : 'text-left'
          }`}
          placeholder={locale === 'ar' ? 'أدخل كلمة المرور' : 'Entrez votre mot de passe'}
          dir={isRTL ? 'rtl' : 'ltr'}
        />
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-green-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-md hover:shadow-lg"
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
            {locale === 'ar' ? 'جارٍ تسجيل الدخول...' : 'Connexion en cours...'}
          </div>
        ) : (
          locale === 'ar' ? 'تسجيل الدخول' : 'Se connecter'
        )}
      </button>

      <div className={`text-center ${isRTL ? 'text-right' : 'text-left'}`}>
        <a
          href={`/stores/${tenantSlug}/auth/forgot-password?locale=${locale}${redirectTo ? `&redirect=${encodeURIComponent(redirectTo)}` : ''}`}
          className="text-sm text-green-600 hover:text-green-700 hover:underline font-medium"
        >
          {locale === 'ar' ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
        </a>
      </div>
    </form>
  )
}