/**
 * Store Admin - Category Management Page
 *
 * Allows store admins to manage categories for their store.
 * Combines category list and create form on one page.
 *
 * Route: /stores/[slug]/admin/categories
 *
 * Features:
 * - List all categories for this store
 * - Create new categories
 * - Edit existing categories (via edit page)
 * - Multi-language category names (AR/FR/EN)
 * - RTL layout for Arabic
 * - Product count per category
 * - Category ordering
 * - Active/inactive status
 * - Permission-based access control
 * - Tenant isolation (only show this store's categories)
 */

import { createServerClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { StoreAdminLayout } from '@/components/store-admin/StoreAdminLayout'
import Link from 'next/link'
import { Plus, FolderTree, Edit, Package, Search } from 'lucide-react'

/**
 * Server action to create a new category
 * Automatically sets tenant_id to current store
 */
async function createCategory(formData: FormData) {
  'use server'

  const supabase = await createServerClient()

  const categoryData = {
    name: formData.get('name') as string,
    name_ar: formData.get('name_ar') as string || null,
    name_fr: formData.get('name_fr') as string || null,
    slug: formData.get('slug') as string,
    description: formData.get('description') as string || null,
    display_order: parseInt(formData.get('display_order') as string) || 0,
    tenant_id: formData.get('tenant_id') as string, // Set from form hidden field
    is_active: true
  }

  const { error } = await supabase
    .from('categories')
    .insert(categoryData)

  if (error) {
    console.error('Error creating category:', error)
    return { success: false, error: error.message }
  }

  const storeSlug = formData.get('store_slug') as string
  const locale = formData.get('locale') as string
  revalidatePath(`/stores/${storeSlug}/admin/categories`)
  redirect(`/stores/${storeSlug}/admin/categories?locale=${locale}`)
}

interface Category {
  id: string
  name: string
  name_ar: string | null
  name_fr: string | null
  slug: string
  description: string | null
  display_order: number
  is_active: boolean
  tenant_id: string | null
  created_at: string
  products?: Array<{ count: number }>
}

interface StoreCategoriesPageProps {
  params: Promise<{
    slug: string  // Store slug from URL
  }>
  searchParams: Promise<{
    locale?: 'fr' | 'ar'  // User's preferred language
  }>
}

export default async function StoreCategoriesPage({ params, searchParams }: StoreCategoriesPageProps) {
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
    redirect(`/stores/${resolvedParams.slug}/auth/signin?redirect=/stores/${resolvedParams.slug}/admin/categories`)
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
   * Note: Using products permission for now since categories are part of product management
   */
  if (!(storeAdmin.permissions as Record<string, boolean>)?.products) {
    redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
  }

  /**
   * Fetch categories for THIS store only with product counts
   */
  const { data: categories } = await supabase
    .from('categories')
    .select(`
      *,
      products:products(count)
    `)
    .eq('tenant_id', tenant.id)
    .order('display_order', { ascending: true })

  const isRTL = locale === 'ar'

  // Translations
  const t = {
    title: locale === 'ar' ? 'إدارة الفئات' : 'Gestion des catégories',
    subtitle: locale === 'ar' ? 'تنظيم المنتجات في فئات' : 'Organiser les produits en catégories',
    addCategory: locale === 'ar' ? 'إضافة فئة' : 'Ajouter une catégorie',
    searchPlaceholder: locale === 'ar' ? 'البحث عن الفئات...' : 'Rechercher des catégories...',
    active: locale === 'ar' ? 'نشط' : 'Actif',
    inactive: locale === 'ar' ? 'غير نشط' : 'Inactif',
    products: locale === 'ar' ? 'منتجات' : 'Produits',
    order: locale === 'ar' ? 'الترتيب' : 'Ordre',
    edit: locale === 'ar' ? 'تعديل' : 'Modifier',
    viewProducts: locale === 'ar' ? 'عرض المنتجات' : 'Voir produits',
    noCategories: locale === 'ar' ? 'لا توجد فئات بعد' : 'Aucune catégorie',
    noCategoriesDesc: locale === 'ar' ? 'ابدأ بإنشاء فئتك الأولى' : 'Commencez par créer votre première catégorie',
    createNew: locale === 'ar' ? 'إنشاء فئة جديدة' : 'Créer une nouvelle catégorie',
    categoryNamePrimary: locale === 'ar' ? 'اسم الفئة (الأساسي)*' : 'Nom de la catégorie (Principal)*',
    categorySlug: locale === 'ar' ? 'الرابط (URL)*' : 'Slug (URL)*',
    slugHint: locale === 'ar' ? 'سيتم استخدامه في الروابط' : 'Utilisé dans les URLs',
    nameFr: locale === 'ar' ? 'الاسم بالفرنسية' : 'Nom en Français',
    nameAr: locale === 'ar' ? 'الاسم بالعربية' : 'Nom en Arabe',
    description: locale === 'ar' ? 'الوصف' : 'Description',
    descriptionPlaceholder: locale === 'ar' ? 'وصف اختياري لهذه الفئة...' : 'Description optionnelle...',
    displayOrder: locale === 'ar' ? 'ترتيب العرض' : 'Ordre d\'affichage',
    orderHint: locale === 'ar' ? 'الأرقام الأقل تظهر أولاً' : 'Les petits nombres apparaissent en premier',
    createButton: locale === 'ar' ? 'إنشاء الفئة' : 'Créer la catégorie',
  }

  return (
    <StoreAdminLayout tenant={tenant} locale={locale}>
      <div className={`p-6 ${isRTL ? 'text-right' : 'text-left'}`}>
        {/* Header */}
        <div className="mb-8">
          <div className={`flex items-center justify-between mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
              <p className="mt-2 text-gray-600">{t.subtitle}</p>
            </div>
            <a
              href="#create-category-form"
              className={`inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <Plus className={`w-5 h-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
              {t.addCategory}
            </a>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5`} />
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              className={`w-full ${isRTL ? 'pr-10 pl-4' : 'pl-10 pr-4'} py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500`}
              dir={isRTL ? 'rtl' : 'ltr'}
            />
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {categories && categories.length > 0 ? (
            categories.map((category) => {
              const categoryName = locale === 'ar'
                ? (category.name_ar || category.name)
                : (category.name_fr || category.name)

              return (
                <div key={category.id} className="bg-white rounded-lg shadow hover:shadow-md transition-shadow border border-gray-200">
                  <div className="p-6">
                    <div className={`flex items-start justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <div className={`flex items-center ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center ${isRTL ? 'ml-3' : 'mr-3'}`}>
                          <FolderTree className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">{categoryName}</h3>
                          <p className="text-sm text-gray-500">/{category.slug}</p>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        category.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {category.is_active ? t.active : t.inactive}
                      </span>
                    </div>

                    {/* Multi-language names */}
                    {(category.name_ar || category.name_fr) && (
                      <div className="mb-4 space-y-1">
                        {category.name_fr && locale === 'ar' && (
                          <p className="text-sm text-gray-600">🇫🇷 {category.name_fr}</p>
                        )}
                        {category.name_ar && locale === 'fr' && (
                          <p className="text-sm text-gray-600" dir="rtl">🇸🇦 {category.name_ar}</p>
                        )}
                      </div>
                    )}

                    {/* Description */}
                    {category.description && (
                      <div className="mb-4">
                        <p className="text-sm text-gray-600 line-clamp-2">{category.description}</p>
                      </div>
                    )}

                    {/* Stats */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-gray-900">
                          {category.products?.[0]?.count || 0}
                        </p>
                        <p className="text-xs text-gray-500">{t.products}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-gray-900">
                          #{category.display_order}
                        </p>
                        <p className="text-xs text-gray-500">{t.order}</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className={`flex justify-between items-center ${isRTL ? 'flex-row-reverse' : ''}`}>
                      <div className={`flex space-x-2 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
                        <Link
                          href={`/stores/${resolvedParams.slug}/admin/products?category=${category.slug}&locale=${locale}`}
                          className="p-2 text-gray-400 hover:text-blue-600 rounded"
                          title={t.viewProducts}
                        >
                          <Package className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/stores/${resolvedParams.slug}/admin/categories/${category.id}/edit?locale=${locale}`}
                          className="p-2 text-gray-400 hover:text-green-600 rounded"
                          title={t.edit}
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                      </div>
                      <Link
                        href={`/stores/${resolvedParams.slug}/admin/products?category=${category.slug}&locale=${locale}`}
                        className="text-xs text-blue-600 hover:text-blue-700"
                      >
                        {t.viewProducts} →
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="col-span-full">
              <div className="text-center py-12">
                <FolderTree className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">{t.noCategories}</h3>
                <p className="text-gray-500 mb-4">{t.noCategoriesDesc}</p>
              </div>
            </div>
          )}
        </div>

        {/* Create New Category Form */}
        <div id="create-category-form" className="bg-white rounded-lg shadow p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">{t.createNew}</h2>

          <form action={createCategory as unknown as (fd: FormData) => Promise<void>} className="space-y-6">
            {/* Hidden fields for tenant and redirect */}
            <input type="hidden" name="tenant_id" value={tenant.id} />
            <input type="hidden" name="store_slug" value={resolvedParams.slug} />
            <input type="hidden" name="locale" value={locale} />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.categoryNamePrimary}
                </label>
                <input
                  type="text"
                  name="name"
                  placeholder="Fresh Produce"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                  dir={isRTL ? 'rtl' : 'ltr'}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.categorySlug}
                </label>
                <input
                  type="text"
                  name="slug"
                  placeholder="fresh-produce"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">{t.slugHint}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.nameFr}
                </label>
                <input
                  type="text"
                  name="name_fr"
                  placeholder="Produits Frais"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.nameAr}
                </label>
                <input
                  type="text"
                  name="name_ar"
                  placeholder="منتجات طازجة"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  dir="rtl"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t.displayOrder}
                </label>
                <input
                  type="number"
                  name="display_order"
                  defaultValue="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">{t.orderHint}</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t.description}
              </label>
              <textarea
                name="description"
                rows={3}
                placeholder={t.descriptionPlaceholder}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                dir={isRTL ? 'rtl' : 'ltr'}
              />
            </div>

            <div className={`flex justify-end ${isRTL ? 'flex-row-reverse' : ''}`}>
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-3 rounded-md hover:bg-blue-700 transition-colors font-medium"
              >
                {t.createButton}
              </button>
            </div>
          </form>
        </div>
      </div>
    </StoreAdminLayout>
  )
}

export async function generateMetadata({ params, searchParams }: StoreCategoriesPageProps) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  const locale = (resolvedSearchParams.locale || 'ar') as 'fr' | 'ar'

  return {
    title: locale === 'ar' ? 'إدارة الفئات' : 'Gestion des catégories',
    description: locale === 'ar'
      ? 'إدارة فئات المنتجات'
      : 'Gérer les catégories de produits',
  }
}
