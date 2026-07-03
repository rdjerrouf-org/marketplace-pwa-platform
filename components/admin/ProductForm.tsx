'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import ImageUpload from './ImageUpload'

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
}

interface ProductFormData {
  tenant_id: string
  category_id: string
  name: string
  name_ar: string
  name_fr: string
  description: string
  description_ar: string
  description_fr: string
  price: number
  sale_price?: number
  stock_quantity: number
  unit: string
  weight?: number
  is_featured: boolean
  is_active: boolean
  image_url?: string
  // Responsive image variants (stored in products.images jsonb)
  images?: { display: string; thumbnail: string } | null
}

/**
 * A single product variant (e.g. a specific size/color combination for apparel,
 * or a finish/dimension option for furniture). Stored in the `product_variants`
 * table with `options` as jsonb ({ size, color }). Each variant carries its own
 * price and stock so a store can sell "M / Black" independently of "L / White".
 */
interface ProductVariant {
  size: string          // e.g. "M", "42" — free text, vertical-agnostic
  color: string         // e.g. "Black", "Bleu"
  price: number         // whole DZD; falls back to product price if 0
  stock_quantity: number
}

interface ProductFormProps {
  tenants: Tenant[]
  categories: Category[]
  initialData?: Partial<ProductFormData>
  isEditing?: boolean
  productId?: string
  isStoreAdmin?: boolean
  locale?: 'fr' | 'ar'
}

export default function ProductForm({
  tenants,
  categories,
  initialData,
  isEditing = false,
  productId,
  isStoreAdmin = false,
  locale = 'ar'
}: ProductFormProps) {
  const router = useRouter()
  const supabase = createClient()
  const isRTL = locale === 'ar'

  const [formData, setFormData] = useState<ProductFormData>({
    tenant_id: initialData?.tenant_id || '',
    category_id: initialData?.category_id || '',
    name: initialData?.name || '',
    name_ar: initialData?.name_ar || '',
    name_fr: initialData?.name_fr || '',
    description: initialData?.description || '',
    description_ar: initialData?.description_ar || '',
    description_fr: initialData?.description_fr || '',
    price: initialData?.price || 0,
    sale_price: initialData?.sale_price || undefined,
    stock_quantity: initialData?.stock_quantity || 0,
    unit: initialData?.unit || 'piece',
    weight: initialData?.weight || undefined,
    is_featured: initialData?.is_featured || false,
    is_active: initialData?.is_active !== false, // Default to true
    image_url: initialData?.image_url || '',
    images: initialData?.images ?? null
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Optional product variants (sizes/colors). Empty = a simple single-SKU product.
  const [variants, setVariants] = useState<ProductVariant[]>([])

  // Add a blank variant row for the owner to fill in
  const addVariant = () => {
    setVariants(prev => [...prev, { size: '', color: '', price: 0, stock_quantity: 0 }])
  }

  // Remove the variant row at the given index
  const removeVariant = (index: number) => {
    setVariants(prev => prev.filter((_, i) => i !== index))
  }

  // Update one field of the variant at the given index
  const updateVariant = (index: number, field: keyof ProductVariant, value: string) => {
    setVariants(prev => prev.map((v, i) =>
      i === index
        ? { ...v, [field]: field === 'price' || field === 'stock_quantity' ? Number(value) || 0 : value }
        : v
    ))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Only variants with at least a size or a color are meaningful
      const filledVariants = variants.filter(v => v.size.trim() || v.color.trim())

      if (isEditing && productId) {
        const { error } = await supabase
          .from('products')
          .update(formData)
          .eq('id', productId)

        if (error) throw error
      } else {
        // Insert the product and get its id so we can attach variants
        const { data: created, error } = await supabase
          .from('products')
          .insert([formData])
          .select('id')
          .single()

        if (error) throw error

        // Persist any variants into product_variants (tenant-scoped, RLS-protected)
        if (created && filledVariants.length > 0) {
          const variantRows = filledVariants.map((v, i) => {
            // Human-readable label from the non-empty option parts, e.g. "M / Black"
            const label = [v.size.trim(), v.color.trim()].filter(Boolean).join(' / ')
            return {
              tenant_id: formData.tenant_id,
              product_id: created.id,
              variant_name: label,
              // Structured options for filtering/display; omit empty keys
              options: {
                ...(v.size.trim() ? { size: v.size.trim() } : {}),
                ...(v.color.trim() ? { color: v.color.trim() } : {}),
              },
              // Fall back to the product's base price when a variant price isn't set
              price: v.price > 0 ? v.price : formData.price,
              stock_quantity: v.stock_quantity,
              sku: `VAR-${Date.now()}-${i}`,
              is_default: i === 0,   // first variant is the default selection
              is_active: true,
            }
          })

          const { error: variantError } = await supabase
            .from('product_variants')
            .insert(variantRows)

          // If variants fail, surface it but the product already exists
          if (variantError) throw variantError
        }
      }

      // Redirect based on admin type
      if (isStoreAdmin && tenants.length > 0) {
        router.push(`/stores/${tenants[0].slug}/admin/products?locale=${locale}`)
      } else {
        router.push('/admin/products')
      }
      router.refresh()
    } catch (err) {
      console.error('Error saving product:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked
              : type === 'number' ? (value === '' ? 0 : Number(value))
              : value
    }))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="text-red-700 text-sm">{error}</div>
        </div>
      )}

      {/* Store Selection - Only show for global admin */}
      {!isStoreAdmin && (
        <div>
          <label htmlFor="tenant_id" className="block text-sm font-medium text-gray-700">
            Store *
          </label>
          <select
            id="tenant_id"
            name="tenant_id"
            value={formData.tenant_id}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="">Select a store</option>
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Category Selection */}
      <div>
        <label htmlFor="category_id" className="block text-sm font-medium text-gray-700">
          {locale === 'ar' ? 'الفئة' : 'Catégorie'}
        </label>
        <select
          id="category_id"
          name="category_id"
          value={formData.category_id}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <option value="">{locale === 'ar' ? 'اختر الفئة' : 'Sélectionner une catégorie'}</option>
          {categories.map((category) => {
            const categoryName = locale === 'ar'
              ? (category.name_ar || category.name)
              : (category.name_fr || category.name)
            return (
              <option key={category.id} value={category.id}>
                {categoryName}
              </option>
            )
          })}
        </select>
      </div>

      {/* Product Names */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            {locale === 'ar' ? 'اسم المنتج (إنجليزي)' : 'Nom du produit (anglais)'} *
          </label>
          <input
            type="text"
            id="name"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="name_ar" className="block text-sm font-medium text-gray-700">
            {locale === 'ar' ? 'اسم المنتج (عربي)' : 'Nom du produit (arabe)'}
          </label>
          <input
            type="text"
            id="name_ar"
            name="name_ar"
            value={formData.name_ar}
            onChange={handleChange}
            dir="rtl"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="name_fr" className="block text-sm font-medium text-gray-700">
            {locale === 'ar' ? 'اسم المنتج (فرنسي)' : 'Nom du produit (français)'}
          </label>
          <input
            type="text"
            id="name_fr"
            name="name_fr"
            value={formData.name_fr}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Descriptions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label htmlFor="description" className="block text-sm font-medium text-gray-700">
            Description (English)
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="description_ar" className="block text-sm font-medium text-gray-700">
            Description (Arabic)
          </label>
          <textarea
            id="description_ar"
            name="description_ar"
            value={formData.description_ar}
            onChange={handleChange}
            rows={3}
            dir="rtl"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="description_fr" className="block text-sm font-medium text-gray-700">
            Description (French)
          </label>
          <textarea
            id="description_fr"
            name="description_fr"
            value={formData.description_fr}
            onChange={handleChange}
            rows={3}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Pricing and Stock */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-gray-700">
            Price (DZD) *
          </label>
          <input
            type="number"
            id="price"
            name="price"
            value={formData.price}
            onChange={handleChange}
            min="0"
            step="0.01"
            required
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="sale_price" className="block text-sm font-medium text-gray-700">
            Sale Price (DZD)
          </label>
          <input
            type="number"
            id="sale_price"
            name="sale_price"
            value={formData.sale_price || ''}
            onChange={handleChange}
            min="0"
            step="0.01"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="stock_quantity" className="block text-sm font-medium text-gray-700">
            Stock Quantity
          </label>
          <input
            type="number"
            id="stock_quantity"
            name="stock_quantity"
            value={formData.stock_quantity}
            onChange={handleChange}
            min="0"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
        <div>
          <label htmlFor="unit" className="block text-sm font-medium text-gray-700">
            Unit
          </label>
          <select
            id="unit"
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          >
            <option value="piece">Piece</option>
            <option value="kg">Kilogram</option>
            <option value="g">Gram</option>
            <option value="l">Liter</option>
            <option value="ml">Milliliter</option>
            <option value="pack">Pack</option>
            <option value="box">Box</option>
          </select>
        </div>
      </div>

      {/* Weight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="weight" className="block text-sm font-medium text-gray-700">
            Weight (grams)
          </label>
          <input
            type="number"
            id="weight"
            name="weight"
            value={formData.weight || ''}
            onChange={handleChange}
            min="0"
            step="0.1"
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Product Image */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Product Image
        </label>
        <ImageUpload
          value={formData.image_url}
          onChange={(url, variants) => setFormData(prev => ({
            ...prev,
            image_url: url,
            images: variants ?? null,
          }))}
          bucket="product-images"
          folder="products"
          maxSize={5}
        />
      </div>

      {/* Checkboxes */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center">
          <input
            id="is_featured"
            name="is_featured"
            type="checkbox"
            checked={formData.is_featured}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="is_featured" className="ml-2 block text-sm text-gray-900">
            Featured Product
          </label>
        </div>
        <div className="flex items-center">
          <input
            id="is_active"
            name="is_active"
            type="checkbox"
            checked={formData.is_active}
            onChange={handleChange}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label htmlFor="is_active" className="ml-2 block text-sm text-gray-900">
            Active
          </label>
        </div>
      </div>

      {/* Variants (sizes / colors) — optional. For apparel, shoes, furniture, etc. */}
      <div className="border-t border-gray-200 pt-6">
        <div className={`flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
          <div>
            <h3 className="text-sm font-medium text-gray-900">
              {locale === 'ar' ? 'المتغيرات (المقاسات / الألوان)' : 'Variantes (tailles / couleurs)'}
            </h3>
            <p className="text-xs text-gray-500">
              {locale === 'ar'
                ? 'اختياري — أضف مقاسات أو ألوانًا لكل منها مخزون وسعر خاص'
                : 'Optionnel — ajoutez des tailles ou couleurs avec leur propre stock et prix'}
            </p>
          </div>
          <button
            type="button"
            onClick={addVariant}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
          >
            {locale === 'ar' ? '+ إضافة متغير' : '+ Ajouter une variante'}
          </button>
        </div>

        {variants.length > 0 && (
          <div className="mt-4 space-y-3">
            {/* Column headers */}
            <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-500 px-1">
              <div className="col-span-3">{locale === 'ar' ? 'المقاس' : 'Taille'}</div>
              <div className="col-span-3">{locale === 'ar' ? 'اللون' : 'Couleur'}</div>
              <div className="col-span-3">{locale === 'ar' ? 'السعر (دج)' : 'Prix (DZD)'}</div>
              <div className="col-span-2">{locale === 'ar' ? 'المخزون' : 'Stock'}</div>
              <div className="col-span-1"></div>
            </div>

            {variants.map((variant, index) => (
              <div key={index} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  aria-label="size"
                  placeholder={locale === 'ar' ? 'M، 42...' : 'M, 42...'}
                  value={variant.size}
                  onChange={(e) => updateVariant(index, 'size', e.target.value)}
                  className="col-span-3 rounded-md border-gray-300 shadow-sm text-sm focus:border-blue-500 focus:ring-blue-500"
                />
                <input
                  type="text"
                  aria-label="color"
                  placeholder={locale === 'ar' ? 'أسود، أبيض...' : 'Noir, Blanc...'}
                  value={variant.color}
                  onChange={(e) => updateVariant(index, 'color', e.target.value)}
                  className="col-span-3 rounded-md border-gray-300 shadow-sm text-sm focus:border-blue-500 focus:ring-blue-500"
                />
                <input
                  type="number"
                  aria-label="variant price"
                  min="0"
                  placeholder={String(formData.price || 0)}
                  value={variant.price || ''}
                  onChange={(e) => updateVariant(index, 'price', e.target.value)}
                  className="col-span-3 rounded-md border-gray-300 shadow-sm text-sm focus:border-blue-500 focus:ring-blue-500"
                />
                <input
                  type="number"
                  aria-label="variant stock"
                  min="0"
                  value={variant.stock_quantity || ''}
                  onChange={(e) => updateVariant(index, 'stock_quantity', e.target.value)}
                  className="col-span-2 rounded-md border-gray-300 shadow-sm text-sm focus:border-blue-500 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => removeVariant(index)}
                  aria-label="remove variant"
                  className="col-span-1 text-red-500 hover:text-red-700 text-sm"
                >
                  ✕
                </button>
              </div>
            ))}
            <p className="text-xs text-gray-400">
              {locale === 'ar'
                ? 'اترك سعر المتغير فارغًا لاستخدام سعر المنتج الأساسي.'
                : 'Laissez le prix d’une variante vide pour utiliser le prix de base du produit.'}
            </p>
          </div>
        )}
      </div>

      {/* Submit Buttons */}
      <div className={`flex items-center justify-end space-x-4 ${isRTL ? 'flex-row-reverse space-x-reverse' : ''}`}>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          {locale === 'ar' ? 'إلغاء' : 'Annuler'}
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
        >
          {loading
            ? (locale === 'ar' ? 'جاري الحفظ...' : 'Enregistrement...')
            : (isEditing
              ? (locale === 'ar' ? 'تحديث المنتج' : 'Mettre à jour le produit')
              : (locale === 'ar' ? 'إنشاء المنتج' : 'Créer le produit')
            )
          }
        </button>
      </div>
    </form>
  )
}