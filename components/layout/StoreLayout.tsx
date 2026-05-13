import { ReactNode } from 'react'
import { ArrowLeft, Search, ShoppingCart, User, Globe } from 'lucide-react'
import Link from 'next/link'
import { Tenant, Category } from '@/lib/supabase/types'
import { CartButton } from '@/components/shop/CartButton'
import { CartSidebar } from '@/components/shop/CartSidebar'

type DbTenant = Tenant
type DbCategory = Category

interface StoreLayoutProps {
  children: ReactNode
  tenant: DbTenant
  categories?: DbCategory[]
  locale?: 'fr' | 'ar'
}

export function StoreLayout({ children, tenant, categories = [], locale = 'fr' }: StoreLayoutProps) {
  const storeName = locale === 'ar' ? (tenant.name_ar || tenant.name) : (tenant.name_fr || tenant.name)
  const isRTL = locale === 'ar'

  return (
    <div className={`min-h-screen bg-gray-50 ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-3">
          {/* Top Row - Logo, Search, Actions */}
          <div className={`flex items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
            {/* Store Logo/Name */}
            <Link href="/" className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-green-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">{storeName.charAt(0)}</span>
              </div>
              <h1 className="text-lg font-bold text-gray-900 hidden md:block">
                {storeName}
              </h1>
            </Link>

            {/* Search Bar - Expanded */}
            <div className="flex-1 max-w-2xl">
              <div className={`flex items-center gap-2 bg-gray-100 rounded-full px-4 py-2 hover:bg-gray-200 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Search className="w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  placeholder={locale === 'ar' ? 'ابحث عن المنتجات...' : 'Rechercher des produits...'}
                  className={`flex-1 bg-transparent outline-none text-gray-700 placeholder-gray-500 ${isRTL ? 'text-right' : 'text-left'}`}
                />
              </div>
            </div>

            {/* Right side - Actions */}
            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
              {/* Language Toggle - Compact */}
              <div className="hidden md:flex items-center gap-1 bg-gray-100 rounded-full p-1">
                <Link
                  href={`/stores/${tenant.slug}?locale=fr`}
                  className={`px-3 py-1 text-xs rounded-full transition-colors ${
                    locale === 'fr'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Fr
                </Link>
                <Link
                  href={`/stores/${tenant.slug}?locale=ar`}
                  className={`px-3 py-1 text-xs rounded-full transition-colors ${
                    locale === 'ar'
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  ع
                </Link>
              </div>

              {/* Cart */}
              <CartButton tenantId={tenant.id} locale={locale} />

              {/* User */}
              <Link
                href={`/stores/${tenant.slug}/auth/signin?locale=${locale}`}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                aria-label={locale === 'ar' ? 'تسجيل الدخول' : 'Se connecter'}
              >
                <User className="w-5 h-5 text-gray-600" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main>
        {children}
      </main>

      {/* Cart Sidebar */}
      <CartSidebar tenantId={tenant.id} tenantSlug={tenant.slug} locale={locale} />

      {/* Footer */}
      <footer className="bg-white border-t mt-12">
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className={`grid grid-cols-1 md:grid-cols-2 gap-6 ${isRTL ? 'text-right' : 'text-left'}`}>
            <div>
              <h3 className="font-semibold text-gray-900 mb-3" style={{ color: tenant.primary_color ?? undefined }}>
                {storeName}
              </h3>
              <div className="space-y-2 text-sm text-gray-600">
                {tenant.contact_phone && (
                  <p>
                    <span className="font-medium">
                      {locale === 'ar' ? 'الهاتف:' : 'Téléphone:'}
                    </span>{' '}
                    {tenant.contact_phone}
                  </p>
                )}
                {tenant.contact_email && (
                  <p>
                    <span className="font-medium">
                      {locale === 'ar' ? 'البريد الإلكتروني:' : 'Email:'}
                    </span>{' '}
                    {tenant.contact_email}
                  </p>
                )}
                {tenant.address && (
                  <p>
                    <span className="font-medium">
                      {locale === 'ar' ? 'العنوان:' : 'Adresse:'}
                    </span>{' '}
                    {tenant.address}
                  </p>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-gray-900 mb-3">
                {locale === 'ar' ? 'معلومات التوصيل' : 'Informations de livraison'}
              </h4>
              <div className="space-y-2 text-sm text-gray-600">
                <p>
                  <span className="font-medium">
                    {locale === 'ar' ? 'رسوم التوصيل:' : 'Frais de livraison:'}
                  </span>{' '}
                  {tenant.delivery_fee} {tenant.currency}
                </p>
                <p>
                  <span className="font-medium">
                    {locale === 'ar' ? 'الحد الأدنى للطلب:' : 'Commande minimale:'}
                  </span>{' '}
                  {tenant.minimum_order} {tenant.currency}
                </p>
              </div>
            </div>
          </div>

          <div className={`mt-6 pt-6 border-t text-center text-sm text-gray-500 ${isRTL ? 'text-right' : 'text-left'}`}>
            <p>
              {locale === 'ar'
                ? 'مدعوم بواسطة منصة البقالة متعددة المستأجرين'
                : 'Propulsé par la plateforme d\'épicerie multi-tenant'
              }
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}