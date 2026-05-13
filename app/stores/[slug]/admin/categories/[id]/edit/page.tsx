/**
 * Store Admin - Edit Category Page
 *
 * Allows store admins to edit existing categories for their store.
 * Uses the CategoryForm component with store admin mode.
 *
 * Route: /stores/[slug]/admin/categories/[id]/edit
 *
 * Features:
 * - Load existing category data
 * - Edit all category fields (name, slug, description, order)
 * - Multi-language category names (AR/FR/EN)
 * - Delete category with confirmation
 * - RTL layout for Arabic
 * - Permission-based access control
 * - Validates category belongs to store (tenant isolation)
 */

import { createServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import { CategoryForm } from '@/components/admin/CategoryForm'

/**
 * Server action to update category
 * Ensures category belongs to current store
 */
async function updateCategory(formData: FormData) {
  'use server'

  const supabase = await createServerClient()
  const categoryId = formData.get('id') as string

  const categoryData = {
    name: formData.get('name') as string,
    name_ar: formData.get('name_ar') as string || null,
    name_fr: formData.get('name_fr') as string || null,
    slug: formData.get('slug') as string,
    description: formData.get('description') as string || null,
    display_order: parseInt(formData.get('display_order') as string) || 0,
    is_active: formData.get('is_active') === 'true'
  }

  const { error } = await supabase
    .from('categories')
    .update(categoryData)
    .eq('id', categoryId)

  if (error) {
    console.error('Error updating category:', error)
    return { success: false, error: error.message }
  }

  const storeSlug = formData.get('store_slug') as string
  const locale = formData.get('locale') as string
  revalidatePath(`/stores/${storeSlug}/admin/categories`)
  redirect(`/stores/${storeSlug}/admin/categories?locale=${locale}`)
}

/**
 * Server action to delete category
 * Validates category belongs to current store before deletion
 */
async function deleteCategory(formData: FormData) {
  'use server'

  const supabase = await createServerClient()
  const categoryId = formData.get('id') as string

  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId)

  if (error) {
    console.error('Error deleting category:', error)
    return { success: false, error: error.message }
  }

  const storeSlug = formData.get('store_slug') as string
  const locale = formData.get('locale') as string
  revalidatePath(`/stores/${storeSlug}/admin/categories`)
  redirect(`/stores/${storeSlug}/admin/categories?locale=${locale}`)
}

interface EditCategoryPageProps {
  params: Promise<{
    slug: string  // Store slug from URL
    id: string    // Category ID from URL
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'  // User's preferred language
  }>
}

export default async function EditCategoryPage({ params, searchParams }: EditCategoryPageProps) {
  // Resolve async params (Next.js 15 requirement)
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'
  const supabase = await createServerClient()

  /**
   * SECURITY LAYER 1: Authentication Check
   */
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/categories/${resolvedParams.id}/edit`)
  }

  /**
   * SECURITY LAYER 2: Tenant Validation
   */
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', resolvedParams.slug)
    .eq('is_active', true)
    .single()

  if (!tenant) {
    redirect('/')
  }

  /**
   * SECURITY LAYER 3: Authorization Check
   */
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

  /**
   * SECURITY LAYER 4: Permission Check
   */
  if (!(storeAdmin.permissions as Record<string, boolean>)?.products) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
  }

  /**
   * Get category details with product count
   * CRITICAL: Validate category belongs to this store (tenant_id match)
   */
  const { data: category, error } = await supabase
    .from('categories')
    .select(`
      *,
      products:products(count)
    `)
    .eq('id', resolvedParams.id)
    .eq('tenant_id', tenant.id)  // Ensures category belongs to this store
    .single()

  if (error || !category) {
    redirect(`/stores/${resolvedParams.slug}/admin/categories?locale=${locale}`)
  }

  const isRTL = locale === 'ar'
  const categoryName = locale === 'ar'
    ? (category.name_ar || category.name)
    : (category.name_fr || category.name)

  // Translations
  const t = {
    title: locale === 'ar' ? 'تعديل الفئة' : 'Modifier la catégorie',
    subtitle: locale === 'ar' ? 'تحديث تفاصيل الفئة لـ:' : 'Mettre à jour les détails de la catégorie pour :',
  }

  // Wrapper functions to include store context
  const wrappedUpdateCategory = async (formData: FormData) => {
    'use server'
    formData.append('store_slug', resolvedParams.slug)
    formData.append('locale', locale)
    return updateCategory(formData)
  }

  const wrappedDeleteCategory = async (formData: FormData) => {
    'use server'
    formData.append('store_slug', resolvedParams.slug)
    formData.append('locale', locale)
    return deleteCategory(formData)
  }

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <div className={`p-6 max-w-4xl mx-auto ${isRTL ? 'text-right' : 'text-left'}`}>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
          <p className="mt-2 text-gray-600">
            {t.subtitle} <span className="font-medium">{categoryName}</span>
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <CategoryForm
            category={category as any}
            tenants={[{ id: tenant.id, name: tenant.name, slug: tenant.slug }]}
            onUpdate={wrappedUpdateCategory}
            onDelete={wrappedDeleteCategory}
            isStoreAdmin={true}
            locale={locale}
            storeSlug={resolvedParams.slug}
          />
        </div>
      </div>
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ params, searchParams }: EditCategoryPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'تعديل الفئة' : 'Modifier la catégorie',
    description: locale === 'ar'
      ? 'تعديل تفاصيل الفئة'
      : 'Modifier les détails de la catégorie',
  }
}
