/**
 * Store Admin - Add New Product Page
 *
 * Allows store admins to create new products for their store.
 * Includes image upload, multi-language support, and inventory management.
 *
 * Route: /stores/[slug]/admin/products/new
 *
 * Features:
 * - Full product creation form with all fields
 * - Image upload with Supabase Storage
 * - Multi-language support (AR/FR/EN)
 * - RTL layout for Arabic
 * - Permission-based access control
 * - Tenant isolation (automatic tenant_id assignment)
 */

import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import ProductForm from '@/components/admin/ProductForm'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

interface NewProductPageProps {
  params: Promise<{
    slug: string  // Store slug from URL (e.g., 'ahmed-grocery')
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'  // User's preferred language
  }>
}

export default async function NewProductPage({ params, searchParams }: NewProductPageProps) {
  // Resolve async params and searchParams (Next.js 15 requirement)
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()

  /**
   * SECURITY LAYER 1: Authentication Check
   * Ensure user is logged in, otherwise redirect to signin page
   * Preserves return URL for post-login redirect
   */
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/products/new`)
  }

  /**
   * SECURITY LAYER 2: Tenant Validation
   * Verify that the store (tenant) exists and is active
   * Prevents access to non-existent or deactivated stores
   */
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', resolvedParams.slug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    redirect('/')  // Store doesn't exist, go to homepage
  }

  /**
   * SECURITY LAYER 3: Authorization Check
   * Verify user is a store admin for THIS specific store
   * RLS policies enforce this at database level, but we check here for UX
   */
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('user_id', user.id)
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)
    .single()

  if (!storeAdmin) {
    redirect(`/stores/${resolvedParams.slug}?locale=${locale}`)  // Not a store admin, go to store homepage
  }

  /**
   * SECURITY LAYER 4: Permission Check
   * Verify user has 'products' permission
   * Supports role-based access control (owner/admin/manager)
   */
  if (!(storeAdmin.permissions as Record<string, boolean>)?.products) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)  // No permission, go to admin dashboard
  }

  /**
   * Fetch categories for this store only
   * Used in product form category dropdown
   * Only active categories are shown
   */
  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, name_ar, name_fr')
    .eq('tenant_id', tenant.id)
    .eq('is_active', true)

  // RTL (Right-to-Left) layout for Arabic language
  const isRTL = locale === 'ar'

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <div className={`max-w-4xl mx-auto ${isRTL ? 'text-right' : 'text-left'}`}>
        {/* Page Header with breadcrumb navigation */}
        <div className="mb-8">
          {/* Back to Products link */}
          <div className={`flex items-center space-x-4 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
            <Link
              href={`/stores/${resolvedParams.slug}/admin/products?locale=${locale}`}
              className="inline-flex items-center text-gray-600 hover:text-gray-900"
            >
              <ArrowLeft className={`w-5 h-5 ${isRTL ? 'ml-1' : 'mr-1'}`} />
              {locale === 'ar' ? 'العودة للمنتجات' : 'Retour aux produits'}
            </Link>
          </div>

          {/* Page title and description */}
          <h1 className="text-3xl font-bold text-gray-900 mt-4">
            {locale === 'ar' ? 'إضافة منتج جديد' : 'Ajouter un nouveau produit'}
          </h1>
          <p className="mt-2 text-gray-600">
            {locale === 'ar'
              ? `إضافة منتج جديد لمتجر ${tenant.name_ar || tenant.name}`
              : `Ajouter un nouveau produit au magasin ${tenant.name_fr || tenant.name}`
            }
          </p>
        </div>

        {/* Product Creation Form */}
        <div className="bg-white rounded-lg shadow p-6">
          <ProductForm
            tenants={[{ id: tenant.id, name: tenant.name, slug: tenant.slug }]}  // Single tenant (this store)
            categories={categories || []}  // Categories for this store
            initialData={{ tenant_id: tenant.id }}  // Pre-fill tenant_id
            isStoreAdmin={true}  // Hide tenant selector, enable store admin mode
            locale={locale}  // Pass language for translations
          />
        </div>
      </div>
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ params, searchParams }: NewProductPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'إضافة منتج جديد' : 'Ajouter un nouveau produit',
    description: locale === 'ar'
      ? 'إضافة منتج جديد للمتجر'
      : 'Ajouter un nouveau produit au magasin',
  }
}
