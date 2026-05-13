/**
 * Store Admin - Edit Product Page
 *
 * Allows store admins to edit existing products.
 * Loads product data and provides form to update all fields.
 *
 * Route: /stores/[slug]/admin/products/[id]/edit
 *
 * Features:
 * - Load existing product data
 * - Edit all product fields
 * - Update product image
 * - Change product status (active/inactive)
 * - Multi-language support (AR/FR/EN)
 * - RTL layout for Arabic
 * - Permission-based access control
 * - Validates product belongs to store (tenant isolation)
 */

import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import ProductForm from '@/components/admin/ProductForm'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface EditProductPageProps {
  params: Promise<{
    slug: string  // Store slug from URL (e.g., 'ahmed-grocery')
    id: string    // Product ID from URL
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'  // User's preferred language
  }>
}

export default async function EditProductPage({ params, searchParams }: EditProductPageProps) {
  // Resolve async params and searchParams (Next.js 15 requirement)
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/products/${resolvedParams.id}/edit`)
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

  // Check if user has permission to manage products
  if (!(storeAdmin.permissions as Record<string, boolean>)?.products) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
  }

  // Get the product
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('*')
    .eq('id', resolvedParams.id)
    .eq('tenant_id', tenant.id)
    .single()

  if (productError || !product) {
    redirect(`/stores/${resolvedParams.slug}/admin/products?locale=${locale}`)
  }

  // Get categories for this store
  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, name_ar, name_fr')
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)

  const isRTL = locale === 'ar'

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <div className={`max-w-4xl mx-auto ${isRTL ? 'text-right' : 'text-left'}`}>
        {/* Header */}
        <div className="mb-8">
          <div className={`flex items-center space-x-4 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <Link
              href={`/stores/${resolvedParams.slug}/admin/products?locale=${locale}`}
              className="inline-flex items-center text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className={`w-5 h-5 ${isRTL ? 'ml-1' : 'mr-1'}`} />
              {locale === 'ar' ? 'العودة للمنتجات' : 'Retour aux produits'}
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mt-4">
            {locale === 'ar' ? 'تعديل المنتج' : 'Modifier le produit'}
          </h1>
          <p className="mt-2 text-gray-600">
            {locale === 'ar'
              ? `تعديل ${product.name_ar || product.name}`
              : `Modifier ${product.name_fr || product.name}`
            }
          </p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <ProductForm
            tenants={[{ id: tenant.id, name: tenant.name, slug: tenant.slug }]}
            categories={categories || []}
            initialData={product as any}
            isEditing={true}
            productId={product.id}
            isStoreAdmin={true}
            locale={locale}
          />
        </div>
      </div>
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ params, searchParams }: EditProductPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'تعديل المنتج' : 'Modifier le produit',
    description: locale === 'ar'
      ? 'تعديل تفاصيل المنتج'
      : 'Modifier les détails du produit',
  }
}
