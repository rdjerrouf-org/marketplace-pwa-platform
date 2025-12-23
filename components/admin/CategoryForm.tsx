'use client'

import { useState } from 'react'
import { Trash2, Save, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface Tenant {
  id: string
  name: string
  slug: string
}

interface Category {
  id: string
  name: string
  name_ar: string | null
  name_fr: string | null
  slug: string
  description: string | null
  display_order: number
  tenant_id: string | null
  is_active: boolean
  products?: Array<{ count: number }>
}

interface CategoryFormProps {
  category: Category
  tenants: Tenant[]
  onUpdate: (formData: FormData) => Promise<any>
  onDelete: (formData: FormData) => Promise<any>
  isStoreAdmin?: boolean  // If true, hide tenant selector and adjust URLs
  locale?: 'fr' | 'ar'    // For multi-language support
  storeSlug?: string      // Store slug for building URLs
}

export function CategoryForm({
  category,
  tenants,
  onUpdate,
  onDelete,
  isStoreAdmin = false,
  locale = 'ar',
  storeSlug
}: CategoryFormProps) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const handleDelete = async () => {
    setIsDeleting(true)
    const formData = new FormData()
    formData.append('id', category.id)
    await onDelete(formData)
  }

  const productCount = category.products?.[0]?.count || 0
  const isRTL = locale === 'ar'

  // Build back URL based on context
  const backUrl = isStoreAdmin && storeSlug
    ? `/stores/${storeSlug}/admin/categories?locale=${locale}`
    : '/admin/categories'

  // Translations
  const t = {
    categoryDetails: locale === 'ar' ? 'تفاصيل الفئة' : 'Détails de la catégorie',
    products: locale === 'ar' ? 'منتجات' : 'produits',
    delete: locale === 'ar' ? 'حذف' : 'Supprimer',
    deleteCategory: locale === 'ar' ? 'حذف الفئة' : 'Supprimer la catégorie',
    deleteConfirm: locale === 'ar' ? 'هل أنت متأكد من حذف' : 'Êtes-vous sûr de supprimer',
    willAffect: locale === 'ar' ? 'سيؤثر هذا على' : 'Cela affectera',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    deleting: locale === 'ar' ? 'جاري الحذف...' : 'Suppression...',
  }

  return (
    <div className={isRTL ? 'text-right' : 'text-left'}>
      {/* Header */}
      <div className={`flex items-center justify-between mb-6 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div className={`flex items-center ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Link
            href={backUrl}
            className={`p-2 text-gray-400 hover:text-gray-600 rounded ${isRTL ? 'ml-4' : 'mr-4'}`}
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">{t.categoryDetails}</h2>
            <p className="text-sm text-gray-500">
              {productCount} {t.products}
            </p>
          </div>
        </div>
        <div className={`flex space-x-2 ${isRTL ? 'space-x-reverse' : ''}`}>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className={`inline-flex items-center px-3 py-2 border border-red-300 text-red-700 rounded-md hover:bg-red-50 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
          >
            <Trash2 className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {t.delete}
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
          <div className={`bg-white rounded-lg p-6 max-w-md mx-4 ${isRTL ? 'text-right' : 'text-left'}`}>
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              {t.deleteCategory}
            </h3>
            <p className="text-gray-700 mb-6">
              {t.deleteConfirm} "<strong>{category.name}</strong>"?
              {productCount > 0 && (
                <span className="text-red-600">
                  {' '}{t.willAffect} {productCount} {t.products}.
                </span>
              )}
            </p>
            <div className={`flex justify-end space-x-3 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
                disabled={isDeleting}
              >
                {t.cancel}
              </button>
              <button
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {isDeleting ? t.deleting : t.delete}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Form */}
      <form action={onUpdate} className="space-y-6">
        <input type="hidden" name="id" value={category.id} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category Name (Primary)*
            </label>
            <input
              type="text"
              name="name"
              defaultValue={category.name}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category Slug (URL)*
            </label>
            <input
              type="text"
              name="slug"
              defaultValue={category.slug}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nom en Français
            </label>
            <input
              type="text"
              name="name_fr"
              defaultValue={category.name_fr || ''}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              الاسم بالعربية
            </label>
            <input
              type="text"
              name="name_ar"
              defaultValue={category.name_ar || ''}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              dir="rtl"
            />
          </div>

          {!isStoreAdmin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Store Assignment
              </label>
              <select
                name="tenant_id"
                defaultValue={category.tenant_id || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">All Stores (Global)</option>
                {tenants.map((tenant) => (
                  <option key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Display Order
            </label>
            <input
              type="number"
              name="display_order"
              defaultValue={category.display_order}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Description
          </label>
          <textarea
            name="description"
            rows={3}
            defaultValue={category.description || ''}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>

        <div>
          <label className="flex items-center">
            <input
              type="checkbox"
              name="is_active"
              value="true"
              defaultChecked={category.is_active}
              className="rounded border-gray-300 text-purple-600 focus:ring-purple-500"
            />
            <span className="ml-2 text-sm text-gray-700">Active (visible to customers)</span>
          </label>
        </div>

        <div className={`flex justify-end space-x-3 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
          <Link
            href={backUrl}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            {t.cancel}
          </Link>
          <button
            type="submit"
            className={`inline-flex items-center px-6 py-3 bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
          >
            <Save className={`w-4 h-4 ${isRTL ? 'ml-2' : 'mr-2'}`} />
            {locale === 'ar' ? 'حفظ التغييرات' : 'Enregistrer les modifications'}
          </button>
        </div>
      </form>
    </div>
  )
}