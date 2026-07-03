import { Database } from '@/lib/supabase/types'

type DbProduct = Database['public']['Tables']['products']['Row']
type DbVariant = Database['public']['Tables']['product_variants']['Row']

/**
 * A purchasable variant of a product (e.g. a size/color combination).
 * `options` holds the structured attributes ({ size, color }) from the
 * product_variants.options jsonb column.
 */
export interface ProductVariant {
  id: string
  name: string                      // variant_name, e.g. "M / Black"
  price: number                     // whole DZD
  options: Record<string, string>   // e.g. { size: "M", color: "Black" }
  stock: number
}

export interface FrontendProduct {
  id: string
  name: string
  name_fr?: string
  name_ar?: string
  description?: string
  description_fr?: string
  description_ar?: string
  price: number
  salePrice?: number
  imageUrl?: string
  unit: string
  stock: number
  isAvailable: boolean
  categoryId?: string
  // Variants (optional). Empty/undefined = a simple single-SKU product.
  variants?: ProductVariant[]
  hasVariants?: boolean
  // Responsive image variants (from products.images jsonb) for srcSet display
  imageVariants?: { display?: string; thumbnail?: string }
}

/** Map raw product_variants rows to the frontend ProductVariant shape. */
export function dbVariantsToFrontend(dbVariants: DbVariant[]): ProductVariant[] {
  return dbVariants
    .filter(v => v.is_active !== false)
    .map(v => ({
      id: v.id,
      name: v.variant_name || '',
      price: Number(v.price ?? 0),
      options: (v.options as Record<string, string>) || {},
      stock: v.stock_quantity ?? 0,
    }))
}

export function dbProductsToFrontend(dbProducts: DbProduct[]): FrontendProduct[] {
  return dbProducts.map(product => ({
    id: product.id,
    name: product.name,
    name_fr: product.name_fr || undefined,
    name_ar: product.name_ar || undefined,
    description: product.description || undefined,
    description_fr: product.description_fr || undefined,
    description_ar: product.description_ar || undefined,
    price: Number(product.price),
    salePrice: product.sale_price ? Number(product.sale_price) : undefined,
    imageUrl: product.image_url || undefined,
    unit: product.unit || 'piece',
    stock: product.stock_quantity || 0,
    isAvailable: (product.is_active === true) && (product.stock_quantity || 0) > 0,
    categoryId: product.category_id || undefined,
    // products.images jsonb may hold { display, thumbnail } responsive variants
    imageVariants: (() => {
      const imgs = product.images as { display?: string; thumbnail?: string } | null | undefined
      return imgs && (imgs.display || imgs.thumbnail)
        ? { display: imgs.display, thumbnail: imgs.thumbnail }
        : undefined
    })()
  }))
}

export function formatPrice(price: number, currency: string = 'DZD'): string {
  return `${price.toFixed(2)} ${currency}`
}

export function getDisplayName(
  product: FrontendProduct,
  locale: 'fr' | 'ar' = 'fr'
): string {
  if (locale === 'ar' && product.name_ar) {
    return product.name_ar
  }
  if (locale === 'fr' && product.name_fr) {
    return product.name_fr
  }
  return product.name
}

export type Product = FrontendProduct

export function getDisplayDescription(
  product: FrontendProduct,
  locale: 'fr' | 'ar' = 'fr'
): string | undefined {
  if (locale === 'ar' && product.description_ar) {
    return product.description_ar
  }
  if (locale === 'fr' && product.description_fr) {
    return product.description_fr
  }
  return product.description
}