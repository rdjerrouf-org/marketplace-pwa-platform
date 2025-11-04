import { notFound } from 'next/navigation'
import { ProductCard } from '@/components/shop/ProductCard'
import { PromoBanner } from '@/components/shop/PromoBanner'
import { ProductTabs } from '@/components/shop/ProductTabs'
import { StoreLayout } from '@/components/layout/StoreLayout'
import { getStoreData } from '@/lib/supabase/queries'
import { dbProductsToFrontend } from '@/lib/utils/product'
import { ShoppingBasket, Apple, Milk, Sandwich, Beef, Carrot, Cookie, Coffee } from 'lucide-react'

interface StorePageProps {
  params: {
    slug: string
  }
  searchParams: {
    locale?: 'fr' | 'ar'
  }
}

export default async function StorePage({ params, searchParams }: StorePageProps) {
  const { slug } = await params
  const resolvedSearchParams = await searchParams
  const locale = resolvedSearchParams.locale || 'fr'

  // Fetch store data from Supabase
  const storeData = await getStoreData(slug)

  if (!storeData) {
    notFound()
  }

  const { tenant, categories, featuredProducts } = storeData

  // Convert database products to frontend format
  const products = dbProductsToFrontend(featuredProducts)

  // Get products with sale prices for promo banners
  const promoProducts = products.filter(p => p.salePrice)

  // Get display name based on locale
  const storeName = locale === 'ar' ? (tenant.name_ar || tenant.name) : tenant.name

  // Category icon mapping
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

  return (
    <StoreLayout tenant={tenant} categories={categories} locale={locale}>
      <div className="bg-gray-50 min-h-screen">
        {/* Store Header Section */}
        <section className="bg-white pt-4 pb-2 px-4 border-b">
          <div className="max-w-6xl mx-auto">
            <div className={`mb-4 ${locale === 'ar' ? 'text-right' : 'text-left'}`}>
              <h1 className="text-sm text-gray-500 mb-1">
                {locale === 'ar' ? 'التوصيل إلى' : 'Livraison à'}
              </h1>
              {tenant.address && (
                <p className="text-base font-semibold text-gray-900">
                  {tenant.address}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Promotional Banners */}
        {promoProducts.length > 0 && (
          <section className="px-4 py-4 bg-white">
            <div className="max-w-6xl mx-auto">
              <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${locale === 'ar' ? 'rtl' : ''}`}>
                {promoProducts.slice(0, 2).map((product, index) => (
                  <PromoBanner
                    key={product.id}
                    product={product}
                    locale={locale}
                    tenantSlug={tenant.slug}
                    variant={index === 0 ? 'primary' : 'secondary'}
                  />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Categories Navigation - Compact Icons */}
        {categories.length > 0 && (
          <section className="bg-white py-6 px-4 border-b">
            <div className={`flex gap-6 overflow-x-auto scrollbar-hide ${locale === 'ar' ? 'flex-row-reverse' : ''} max-w-6xl mx-auto`}>
              {categories.map((category) => {
                const categoryName = locale === 'ar' ?
                  (category.name_ar || category.name) :
                  category.name
                const IconComponent = getCategoryIcon(categoryName)

                return (
                  <a
                    key={category.id}
                    href={`/stores/${tenant.slug}/category/${category.slug}?locale=${locale}`}
                    className="flex flex-col items-center gap-2 min-w-[80px] cursor-pointer group"
                  >
                    <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-green-600 rounded-2xl flex items-center justify-center group-hover:from-green-500 group-hover:to-green-700 transition-all duration-300 shadow-md group-hover:shadow-lg transform group-hover:scale-105">
                      <IconComponent className="w-8 h-8 text-white" />
                    </div>
                    <span className={`text-xs text-gray-700 text-center font-medium leading-tight ${locale === 'ar' ? 'text-right' : 'text-left'}`}>
                      {categoryName}
                    </span>
                  </a>
                )
              })}
            </div>
          </section>
        )}

        {/* Products Section with Tabs */}
        <section className="px-4 py-6">
          <div className="max-w-6xl mx-auto">
            {/* Product Tabs */}
            <div className="mb-6">
              <ProductTabs locale={locale} />
            </div>

            {/* Product Grid */}
            {products.length > 0 ? (
              <div
                className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
                data-testid="product-grid"
              >
                {products.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    locale={locale}
                    gradientIndex={index}
                    tenantId={tenant.id}
                    tenantSlug={tenant.slug}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-500">
                  {locale === 'ar' ?
                    'لا توجد منتجات متاحة حالياً' :
                    'Aucun produit en vedette disponible pour le moment'
                  }
                </p>
              </div>
            )}
          </div>
        </section>

      </div>
    </StoreLayout>
  )
}