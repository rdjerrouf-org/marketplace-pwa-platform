/**
 * Store Admin - View Product Details Page
 *
 * Comprehensive product information display with recent orders and quick actions.
 * Provides store admins with complete product overview.
 *
 * Route: /stores/[slug]/admin/products/[id]
 *
 * Features:
 * - Full product information display
 * - Large product image with status badges
 * - Multi-language product details (AR/FR/EN)
 * - RTL layout for Arabic
 * - Recent orders containing this product
 * - Quick stats sidebar (weight, dates, etc.)
 * - Quick actions:
 *   - Edit product (if user has permission)
 *   - Preview product in storefront (opens in new tab)
 * - Permission-based UI (edit button only shows if user has products permission)
 * - Tenant isolation (validates product belongs to store)
 *
 * Sections:
 * - Product Image & Basic Info (name, price, stock, category, SKU)
 * - Description (multilingual)
 * - Recent Orders (last 5 orders containing this product)
 * - Quick Stats Sidebar (unit, weight, created/updated dates)
 * - Actions Sidebar (edit, preview in store)
 */

import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import { ProductImageGallery } from '@/components/store-admin/ProductImageGallery'
import Link from 'next/link'
import { ArrowLeft, Edit, Eye, EyeOff, Package, Tag, TrendingUp, DollarSign } from 'lucide-react'
import Image from 'next/image'

interface ViewProductPageProps {
  params: Promise<{
    slug: string  // Store slug from URL (e.g., 'ahmed-grocery')
    id: string    // Product ID from URL
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'  // User's preferred language
  }>
}

export default async function ViewProductPage({ params, searchParams }: ViewProductPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/products/${resolvedParams.id}`)
  }

  // Get tenant information
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', resolvedParams.slug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    redirect('/')
  }

  // Check if user is authorized to access this store's admin
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${resolvedParams.slug}?locale=${locale}`)
  }

  // Get the product with category
  const { data: product, error: productError } = await supabase
    .from('products')
    .select(`
      *,
      categories (
        id,
        name,
        name_ar,
        name_fr
      )
    `)
    .eq('id', resolvedParams.id)
    .eq('tenant_id', tenant.id)
    .single()

  if (productError || !product) {
    redirect(`/stores/${resolvedParams.slug}/admin/products?locale=${locale}`)
  }

  // Get recent orders for this product
  const { data: recentOrders } = await supabase
    .from('order_items')
    .select(`
      *,
      orders (
        id,
        order_number,
        created_at,
        status,
        customer_name
      )
    `)
    .eq('product_id', product.id)
    .order('created_at', { ascending: false })
    .limit(5)

  const isRTL = locale === 'ar'
  const productName = locale === 'ar' ? (product.name_ar || product.name) : (product.name_fr || product.name)
  const description = locale === 'ar' ? (product.description_ar || product.description) : (product.description_fr || product.description)
  const categoryName = product.categories
    ? (locale === 'ar' ? (product.categories.name_ar || product.categories.name) : (product.categories.name_fr || product.categories.name))
    : (locale === 'ar' ? 'غير مصنف' : 'Non catégorisé')

  const canEdit = (storeAdmin.permissions as Record<string, boolean>)?.products === true

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <div className={`max-w-6xl mx-auto ${isRTL ? 'text-right' : 'text-left'}`}>
        {/* Header */}
        <div className="mb-8">
          <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div className={`flex items-center space-x-4 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
              <Link
                href={`/stores/${resolvedParams.slug}/admin/products?locale=${locale}`}
                className="inline-flex items-center text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className={`w-5 h-5 ${isRTL ? 'ml-1' : 'mr-1'}`} />
                {locale === 'ar' ? 'العودة للمنتجات' : 'Retour aux produits'}
              </Link>
            </div>
            {canEdit && (
              <Link
                href={`/stores/${resolvedParams.slug}/admin/products/${product.id}/edit?locale=${locale}`}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Edit className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                {locale === 'ar' ? 'تعديل المنتج' : 'Modifier'}
              </Link>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Product Image and Basic Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Image */}
                <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden relative">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={productName}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-24 h-24 text-gray-400" />
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className={`absolute top-4 ${isRTL ? 'left-4' : 'right-4'}`}>
                    {product.is_active ? (
                      <span className="bg-green-100 text-green-800 px-3 py-1 text-sm rounded-full flex items-center gap-2">
                        <Eye className="w-4 h-4" />
                        {locale === 'ar' ? 'نشط' : 'Actif'}
                      </span>
                    ) : (
                      <span className="bg-red-100 text-red-800 px-3 py-1 text-sm rounded-full flex items-center gap-2">
                        <EyeOff className="w-4 h-4" />
                        {locale === 'ar' ? 'غير نشط' : 'Inactif'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Basic Info */}
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-4">{productName}</h1>

                  <div className="space-y-3">
                    <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <Tag className="w-5 h-5 text-gray-400" />
                      <span className="text-gray-600">{categoryName}</span>
                    </div>

                    {product.sku && (
                      <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <Package className="w-5 h-5 text-gray-400" />
                        <span className="text-gray-600">SKU: {product.sku}</span>
                      </div>
                    )}

                    <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <DollarSign className="w-5 h-5 text-gray-400" />
                      <div>
                        <p className="text-2xl font-bold text-gray-900">
                          {product.price} {tenant.currency}
                        </p>
                        {product.sale_price && (
                          <p className="text-lg text-green-600">
                            {locale === 'ar' ? 'عرض:' : 'Promo:'} {product.sale_price} {tenant.currency}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <TrendingUp className="w-5 h-5 text-gray-400" />
                      <span className="text-gray-600">
                        {locale === 'ar' ? 'المخزون:' : 'Stock:'} {product.stock_quantity || 0} {product.unit}
                      </span>
                    </div>
                  </div>

                  {product.is_featured && (
                    <div className="mt-4">
                      <span className="inline-flex items-center px-3 py-1 bg-yellow-100 text-yellow-800 text-sm rounded-full">
                        ⭐ {locale === 'ar' ? 'منتج مميز' : 'Produit en vedette'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              {description && (
                <div className="mt-6 pt-6 border-t">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    {locale === 'ar' ? 'الوصف' : 'Description'}
                  </h3>
                  <p className="text-gray-600 whitespace-pre-wrap">{description}</p>
                </div>
              )}

              {/* Product Images Gallery */}
              <div className="mt-6 pt-6 border-t">
                <ProductImageGallery
                  productId={product.id}
                  tenantId={tenant.id}
                  locale={locale}
                  canEdit={canEdit}
                />
              </div>
            </div>

            {/* Recent Orders */}
            {recentOrders && recentOrders.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {locale === 'ar' ? 'الطلبات الأخيرة' : 'Commandes récentes'}
                </h3>
                <div className="space-y-3">
                  {recentOrders.map((item: any) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between p-3 bg-gray-50 rounded-lg ${isRTL ? 'flex-row-reverse' : ''}`}
                    >
                      <div>
                        <p className="font-medium">{item.orders?.order_number}</p>
                        <p className="text-sm text-gray-600">{item.orders?.customer_name}</p>
                      </div>
                      <div className={`${isRTL ? 'text-left' : 'text-right'}`}>
                        <p className="text-sm font-medium">{item.quantity} x {item.unit_price} {tenant.currency}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(item.orders?.created_at).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {locale === 'ar' ? 'معلومات سريعة' : 'Informations rapides'}
              </h3>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-600">{locale === 'ar' ? 'الوحدة' : 'Unité'}</p>
                  <p className="text-lg font-medium">{product.unit}</p>
                </div>

                {product.weight && (
                  <div>
                    <p className="text-sm text-gray-600">{locale === 'ar' ? 'الوزن' : 'Poids'}</p>
                    <p className="text-lg font-medium">{product.weight}g</p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-gray-600">{locale === 'ar' ? 'تاريخ الإنشاء' : 'Date de création'}</p>
                  <p className="text-lg font-medium">
                    {new Date(product.created_at ?? '').toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-600">{locale === 'ar' ? 'آخر تحديث' : 'Dernière mise à jour'}</p>
                  <p className="text-lg font-medium">
                    {new Date(product.updated_at ?? '').toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR')}
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {locale === 'ar' ? 'الإجراءات' : 'Actions'}
              </h3>
              <div className="space-y-3">
                {canEdit && (
                  <Link
                    href={`/stores/${resolvedParams.slug}/admin/products/${product.id}/edit?locale=${locale}`}
                    className="block w-full px-4 py-2 bg-blue-600 text-white text-center rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    {locale === 'ar' ? 'تعديل المنتج' : 'Modifier le produit'}
                  </Link>
                )}

                <Link
                  href={`/stores/${resolvedParams.slug}/product/${product.id}?locale=${locale}`}
                  className="block w-full px-4 py-2 bg-gray-100 text-gray-700 text-center rounded-lg hover:bg-gray-200 transition-colors"
                  target="_blank"
                >
                  {locale === 'ar' ? 'معاينة في المتجر' : 'Aperçu dans la boutique'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ params, searchParams }: ViewProductPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'تفاصيل المنتج' : 'Détails du produit',
    description: locale === 'ar'
      ? 'عرض تفاصيل المنتج الكاملة'
      : 'Voir les détails complets du produit',
  }
}
