/**
 * Image URL helpers — responsive srcSet + safe fallbacks.
 *
 * Ported/adapted from the marketdz pipeline. Works today with a single product
 * image_url, and automatically produces a responsive srcSet once thumbnail/display
 * variants are stored (see generateImageVariants in image-compression.ts).
 */

const PRODUCT_PLACEHOLDER = '/images/product-placeholder.svg'

export interface ImageVariantUrls {
  original?: string
  display?: string
  thumbnail?: string
}

/**
 * Normalize a stored image reference into a usable URL.
 * - null/undefined → local placeholder (no 404 round-trip)
 * - full URL       → as-is
 * - storage path   → public URL in the product-images bucket
 */
export function fixPhotoUrl(url: string | undefined | null): string {
  if (!url) return PRODUCT_PLACEHOLDER
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  return `${supabaseUrl}/storage/v1/object/public/product-images/${url}`
}

/**
 * Build responsive image URLs. When variants exist, returns a srcSet spanning
 * thumbnail (300w) → display (800w) → original (1200w) so the browser fetches the
 * smallest image that fits the layout — the main egress win. With no variants it
 * falls back cleanly to the single URL.
 */
export function getResponsiveImageUrls(
  baseUrl: string,
  variants?: ImageVariantUrls
): { src: string; srcSet?: string } {
  const base = fixPhotoUrl(baseUrl)
  if (!variants || (!variants.thumbnail && !variants.display)) {
    return { src: base }
  }

  const srcSet = [
    variants.thumbnail && `${fixPhotoUrl(variants.thumbnail)} 300w`,
    variants.display && `${fixPhotoUrl(variants.display)} 800w`,
    `${variants.original ? fixPhotoUrl(variants.original) : base} 1200w`,
  ]
    .filter(Boolean)
    .join(', ')

  return { src: fixPhotoUrl(variants.display) || base, srcSet }
}
