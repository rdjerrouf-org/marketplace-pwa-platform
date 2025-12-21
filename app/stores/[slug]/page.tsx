import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { ProductCard } from '@/components/shop/ProductCard'
import { getStoreData } from '@/lib/supabase/queries'
import { dbProductsToFrontend } from '@/lib/utils/product'
import { CartButton } from '@/components/shop/CartButton'
import { CartSidebar } from '@/components/shop/CartSidebar'
import { UserMenu } from '@/components/layout/UserMenu'
import {
  ShoppingBasket, Apple, Milk, Sandwich, Beef, Carrot, Cookie, Coffee,
  Clock, Phone, Mail, MapPin, Truck, CircleDollarSign, Star, Search, ArrowLeft
} from 'lucide-react'

interface StorePageProps {
  params: Promise<{
    slug: string
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'
  }>
}

export default async function StorePage({ params, searchParams }: StorePageProps) {
  const { slug } = await params
  const resolvedSearchParams = await searchParams
  const locale = resolvedSearchParams.locale || 'fr'

  const storeData = await getStoreData(slug)

  if (!storeData) {
    notFound()
  }

  const { tenant, categories, featuredProducts } = storeData
  const products = dbProductsToFrontend(featuredProducts)
  const storeName = locale === 'ar' ? (tenant.name_ar || tenant.name) : locale === 'fr' ? (tenant.name_fr || tenant.name) : tenant.name
  const isRTL = locale === 'ar'

  const getCategoryIcon = (categoryName: string) => {
    const name = categoryName.toLowerCase()
    if (name.includes('fruits') || name.includes('فواكه')) return Apple
    if (name.includes('dairy') || name.includes('ألبان')) return Milk
    if (name.includes('bread') || name.includes('خبز')) return Sandwich
    if (name.includes('meat') || name.includes('لحوم')) return Beef
    if (name.includes('vegetables') || name.includes('خضروات')) return Carrot
    if (name.includes('snacks') || name.includes('وجبات')) return Cookie
    if (name.includes('beverages') || name.includes('مشروبات')) return Coffee
    return ShoppingBasket
  }

  const storeHours = {
    open: '08:00',
    close: '22:00',
    isOpen: true,
  }

  return (
    <div className={`min-h-screen ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Sticky Header with Glass Effect */}
      <header className="bg-white/90 backdrop-blur-md shadow-md border-b sticky top-0 z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/" className="p-2 hover:bg-green-50 rounded-full transition-colors">
                <ArrowLeft className={`w-5 h-5 text-green-700 ${isRTL ? 'rotate-180' : ''}`} />
              </Link>
              <div>
                <div className="font-bold text-green-700">{storeName}</div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <MapPin className="w-3 h-3" />
                  <span className="truncate max-w-[150px]">{tenant.address}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href={`/stores/${tenant.slug}?locale=fr`}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  locale === 'fr' ? 'bg-green-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                Français
              </Link>
              <Link
                href={`/stores/${tenant.slug}?locale=ar`}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  locale === 'ar' ? 'bg-green-600 text-white' : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                العربية
              </Link>
              <Link
                href={`/stores/${tenant.slug}/search?locale=${locale}`}
                className="p-2 hover:bg-green-50 rounded-full transition-colors"
              >
                <Search className="w-5 h-5 text-gray-700" />
              </Link>
              <CartButton tenantId={tenant.id} locale={locale} />
              <UserMenu tenantSlug={tenant.slug} locale={locale} />
            </div>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Banner with Parallax Effect */}
        <section className="relative bg-gradient-to-br from-green-500 via-green-600 to-emerald-700 overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
              backgroundSize: '30px 30px'
            }}></div>
          </div>

          <div className="relative max-w-7xl mx-auto px-4 py-12 md:py-20">
            <div className="flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <div className="inline-flex items-center justify-center p-4 bg-white rounded-2xl shadow-2xl mb-6 mx-auto md:mx-0">
                  {tenant.logo_url ? (
                    <Image
                      src={tenant.logo_url}
                      alt={storeName}
                      width={80}
                      height={80}
                      className="rounded-lg object-cover"
                    />
                  ) : (
                    <ShoppingBasket className="w-16 h-16 text-green-600" />
                  )}
                </div>

                <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">
                  {storeName}
                </h1>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-6">
                  <div className={`px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium ${
                    storeHours.isOpen ? 'bg-emerald-400' : 'bg-red-400'
                  } text-white`}>
                    <Clock className="w-4 h-4" />
                    <span>{storeHours.isOpen ?
                      (locale === 'ar' ? 'مفتوح الآن' : 'Ouvert maintenant') :
                      (locale === 'ar' ? 'مغلق الآن' : 'Fermé maintenant')}
                    </span>
                  </div>

                  {tenant.average_rating && (
                    <div className="px-4 py-2 bg-amber-400 text-white rounded-full flex items-center gap-2 text-sm font-medium">
                      <Star className="w-4 h-4 fill-white stroke-amber-500" />
                      <span>{tenant.average_rating.toFixed(1)}</span>
                    </div>
                  )}

                  <div className="px-4 py-2 bg-white/20 backdrop-blur-sm text-white rounded-full flex items-center gap-2 text-sm font-medium">
                    <Truck className="w-4 h-4" />
                    <span>{tenant.delivery_fee / 100} DZD</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-white max-w-2xl">
                  <div className="bg-white/15 backdrop-blur-sm rounded-xl p-4 hover:bg-white/20 transition-colors">
                    <MapPin className="w-5 h-5 mb-2 opacity-90" />
                    <p className="text-sm opacity-90 font-medium">{tenant.address}</p>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-xl p-4 hover:bg-white/20 transition-colors">
                    <Clock className="w-5 h-5 mb-2 opacity-90" />
                    <p className="text-sm opacity-90 font-medium">{storeHours.open} - {storeHours.close}</p>
                  </div>
                  <div className="bg-white/15 backdrop-blur-sm rounded-xl p-4 hover:bg-white/20 transition-colors">
                    <CircleDollarSign className="w-5 h-5 mb-2 opacity-90" />
                    <p className="text-sm opacity-90 font-medium">
                      {locale === 'ar' ? 'حد أدنى' : 'Min'}: {tenant.minimum_order / 100} DZD
                    </p>
                  </div>
                </div>
              </div>

              <div className="hidden lg:block relative">
                <div className="relative w-80 h-80">
                  <div className="absolute inset-0 bg-white/20 rounded-full blur-3xl"></div>
                  <ShoppingBasket className="relative w-full h-full text-white/30" strokeWidth={0.5} />
                </div>
              </div>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-16 overflow-hidden">
            <svg className="absolute bottom-0 w-full h-16" viewBox="0 0 1200 120" preserveAspectRatio="none">
              <path
                d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z"
                fill="#ffffff"
              ></path>
            </svg>
          </div>
        </section>

        {/* Search Bar Section */}
        <div className="bg-white py-6 border-b shadow-sm">
          <div className="max-w-7xl mx-auto px-4">
            <div className={`relative ${isRTL ? 'text-right' : 'text-left'}`}>
              <input
                type="text"
                placeholder={locale === 'ar' ? 'ابحث عن منتجات...' : 'Rechercher des produits...'}
                className={`w-full py-3 ${isRTL ? 'pr-5 pl-12' : 'pl-5 pr-12'} rounded-xl border border-gray-200 shadow-sm focus:border-green-500 focus:ring focus:ring-green-200 focus:ring-opacity-50 ${isRTL ? 'text-right' : 'text-left'}`}
                dir={isRTL ? 'rtl' : 'ltr'}
              />
              <div className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-3' : 'right-0 pr-3'} flex items-center pointer-events-none`}>
                <Search className="w-5 h-5 text-gray-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Categories Section */}
        {categories.length > 0 && (
          <section className="py-10 bg-gradient-to-b from-white to-gray-50">
            <div className="max-w-7xl mx-auto px-4">
              <h2 className="text-2xl md:text-3xl font-bold mb-8 text-gray-800 flex items-center gap-3">
                <div className="w-2 h-8 bg-green-500 rounded-full"></div>
                {locale === 'ar' ? 'التصنيفات' : 'Catégories'}
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {categories.map((category, index) => {
                  const categoryName = locale === 'ar' ? (category.name_ar || category.name) : (category.name_fr || category.name)
                  const IconComponent = getCategoryIcon(categoryName)

                  return (
                    <Link
                      key={category.id}
                      href={`/stores/${tenant.slug}/category/${category.slug}?locale=${locale}`}
                      className="group"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <div className="flex flex-col items-center gap-3 p-4 rounded-2xl transition-all bg-white shadow-sm hover:shadow-lg hover:-translate-y-1 duration-300">
                        <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-md">
                          <IconComponent className="w-7 h-7 text-white" strokeWidth={2.5} />
                        </div>
                        <span className="text-xs font-bold text-center text-gray-700 group-hover:text-green-600 transition-colors leading-tight">
                          {categoryName}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* Featured Products */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                  {locale === 'ar' ? 'المنتجات المميزة' : 'Produits en vedette'}
                </h2>
                <div className="w-24 h-1.5 bg-green-500 mt-3 rounded-full"></div>
              </div>
              <Link
                href={`/stores/${tenant.slug}/products?locale=${locale}`}
                className="bg-green-50 text-green-700 font-medium px-5 py-2.5 rounded-lg hover:bg-green-100 transition-colors flex items-center gap-2"
              >
                {locale === 'ar' ? 'عرض الكل' : 'Voir tout'}
                <ArrowLeft className={`w-4 h-4 ${isRTL ? '' : 'rotate-180'}`} />
              </Link>
            </div>

            {products.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6" data-testid="product-grid">
                {products.map((product, index) => (
                  <div
                    key={product.id}
                    className="transform transition-all duration-300 hover:scale-105"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <ProductCard
                      product={product}
                      locale={locale}
                      gradientIndex={index}
                      tenantId={tenant.id}
                      tenantSlug={tenant.slug}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-gray-100">
                <div className="bg-gray-100 w-24 h-24 mx-auto rounded-full flex items-center justify-center mb-6">
                  <ShoppingBasket className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-700 mb-2">
                  {locale === 'ar' ? 'لا توجد منتجات مميزة' : 'Aucun produit en vedette'}
                </h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  {locale === 'ar'
                    ? 'ستتوفر المنتجات المميزة قريبًا. يرجى التحقق لاحقًا.'
                    : 'Les produits en vedette seront bientôt disponibles. Veuillez vérifier ultérieurement.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Store Information */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4">
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-3xl overflow-hidden shadow-xl border border-green-100">
              <div className="relative p-8 pb-16 bg-gradient-to-r from-green-600 to-emerald-600 text-white">
                <h3 className="text-3xl font-bold mb-2">
                  {locale === 'ar' ? 'معلومات المتجر' : 'Informations du magasin'}
                </h3>
                <p className="text-green-50 max-w-lg">
                  {locale === 'ar'
                    ? 'كل ما تحتاج معرفته عن متجرنا وخدماتنا المتميزة'
                    : 'Tout ce que vous devez savoir sur notre magasin et nos services'}
                </p>

                <div className="absolute bottom-0 right-0 opacity-10">
                  <ShoppingBasket className="w-40 h-40" />
                </div>

                <div className="absolute bottom-0 left-0 right-0 h-8 overflow-hidden">
                  <svg className="absolute bottom-0 w-full h-8" viewBox="0 0 1200 120" preserveAspectRatio="none">
                    <path
                      d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V0H0V27.35A600.21,600.21,0,0,0,321.39,56.44Z"
                      fill="#ffffff"
                    ></path>
                  </svg>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 p-8 relative -mt-8">
                {tenant.contact_phone && (
                  <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow duration-300">
                    <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mb-4">
                      <Phone className="w-7 h-7 text-blue-600" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">
                      {locale === 'ar' ? 'الهاتف' : 'Téléphone'}
                    </h4>
                    <p className="text-gray-700">{tenant.contact_phone}</p>
                    <a
                      href={`tel:${tenant.contact_phone}`}
                      className="mt-4 inline-block text-blue-600 hover:text-blue-700 font-medium"
                    >
                      {locale === 'ar' ? 'اتصل الآن' : 'Appeler maintenant'}
                    </a>
                  </div>
                )}

                {tenant.contact_email && (
                  <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow duration-300">
                    <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mb-4">
                      <Mail className="w-7 h-7 text-amber-600" />
                    </div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-2">
                      {locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}
                    </h4>
                    <p className="text-gray-700 break-all">{tenant.contact_email}</p>
                    <a
                      href={`mailto:${tenant.contact_email}`}
                      className="mt-4 inline-block text-amber-600 hover:text-amber-700 font-medium"
                    >
                      {locale === 'ar' ? 'راسلنا' : 'Nous contacter'}
                    </a>
                  </div>
                )}

                <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow duration-300">
                  <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mb-4">
                    <Clock className="w-7 h-7 text-purple-600" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">
                    {locale === 'ar' ? 'ساعات العمل' : 'Heures d\'ouverture'}
                  </h4>
                  <p className="text-gray-700">{storeHours.open} - {storeHours.close}</p>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow duration-300">
                  <div className="w-14 h-14 bg-green-100 rounded-2xl flex items-center justify-center mb-4">
                    <Truck className="w-7 h-7 text-green-600" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">
                    {locale === 'ar' ? 'رسوم التوصيل' : 'Frais de livraison'}
                  </h4>
                  <p className="text-gray-700">{tenant.delivery_fee / 100} {tenant.currency}</p>
                </div>

                <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-xl transition-shadow duration-300">
                  <div className="w-14 h-14 bg-orange-100 rounded-2xl flex items-center justify-center mb-4">
                    <CircleDollarSign className="w-7 h-7 text-orange-600" />
                  </div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-2">
                    {locale === 'ar' ? 'الحد الأدنى للطلب' : 'Commande minimale'}
                  </h4>
                  <p className="text-gray-700">{tenant.minimum_order / 100} {tenant.currency}</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <CartSidebar tenantId={tenant.id} tenantSlug={tenant.slug} locale={locale} />

      <footer className="bg-gray-900 text-white pt-16 pb-8 mt-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center">
            <p className="text-gray-500 text-sm">
              {locale === 'ar'
                ? 'مدعوم بواسطة منصة البقالة © 2023'
                : 'Propulsé par Grocery PWA Platform © 2023'}
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
