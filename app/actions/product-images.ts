'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Product Images Server Actions
 *
 * Actions for managing multiple images per product.
 */

// ============================================================================
// Types
// ============================================================================

export interface ProductImage {
  id: string
  product_id: string
  tenant_id: string
  image_url: string
  alt_text: string | null
  display_order: number
  is_primary: boolean
  created_at: string
  updated_at: string
}

export interface ProductImageInput {
  image_url: string
  alt_text?: string
  display_order?: number
  is_primary?: boolean
}

// ============================================================================
// Product Images Actions
// ============================================================================

/**
 * Get all images for a product
 */
export async function getProductImages(
  productId: string
): Promise<{ data: ProductImage[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    const { data: images, error } = await supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('display_order', { ascending: true })

    if (error) throw error

    return { data: images as ProductImage[], error: null }
  } catch (err) {
    console.error('Error fetching product images:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch product images'
    }
  }
}

/**
 * Add an image to a product
 */
export async function addProductImage(
  productId: string,
  tenantId: string,
  input: ProductImageInput
): Promise<{ data: ProductImage | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has permission
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !(admin.permissions as Record<string, unknown>)?.products) {
      return { data: null, error: 'Not authorized' }
    }

    // Verify product belongs to tenant
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('tenant_id', tenantId)
      .single()

    if (!product) {
      return { data: null, error: 'Product not found' }
    }

    // Get next display order if not specified
    let displayOrder = input.display_order ?? 0
    if (input.display_order === undefined) {
      const { data: existingImages } = await supabase
        .from('product_images')
        .select('display_order')
        .eq('product_id', productId)
        .order('display_order', { ascending: false })
        .limit(1)

      if (existingImages && existingImages.length > 0) {
        displayOrder = (existingImages[0].display_order || 0) + 1
      }
    }

    // Insert image
    const { data: image, error } = await supabase
      .from('product_images')
      .insert({
        product_id: productId,
        tenant_id: tenantId,
        image_url: input.image_url,
        alt_text: input.alt_text || null,
        display_order: displayOrder,
        is_primary: input.is_primary || false
      })
      .select()
      .single()

    if (error) throw error

    // Revalidate product pages
    revalidatePath(`/stores/[slug]/admin/products`)
    revalidatePath(`/stores/[slug]/admin/products/${productId}`)
    revalidatePath(`/stores/[slug]/product/${productId}`)

    return { data: image as ProductImage, error: null }
  } catch (err) {
    console.error('Error adding product image:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to add product image'
    }
  }
}

/**
 * Update a product image
 */
export async function updateProductImage(
  imageId: string,
  tenantId: string,
  input: Partial<ProductImageInput>
): Promise<{ data: ProductImage | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has permission
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !(admin.permissions as Record<string, unknown>)?.products) {
      return { data: null, error: 'Not authorized' }
    }

    // Update image
    const { data: image, error } = await supabase
      .from('product_images')
      .update({
        ...input,
        updated_at: new Date().toISOString()
      })
      .eq('id', imageId)
      .eq('tenant_id', tenantId)
      .select()
      .single()

    if (error) throw error

    // Revalidate product pages
    revalidatePath(`/stores/[slug]/admin/products`)

    return { data: image as ProductImage, error: null }
  } catch (err) {
    console.error('Error updating product image:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update product image'
    }
  }
}

/**
 * Delete a product image
 */
export async function deleteProductImage(
  imageId: string,
  tenantId: string
): Promise<{ error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Verify user has permission
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !(admin.permissions as Record<string, unknown>)?.products) {
      return { error: 'Not authorized' }
    }

    // Delete image
    const { error } = await supabase
      .from('product_images')
      .delete()
      .eq('id', imageId)
      .eq('tenant_id', tenantId)

    if (error) throw error

    // Revalidate product pages
    revalidatePath(`/stores/[slug]/admin/products`)

    return { error: null }
  } catch (err) {
    console.error('Error deleting product image:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to delete product image'
    }
  }
}

/**
 * Set primary image for a product
 */
export async function setPrimaryImage(
  imageId: string,
  productId: string,
  tenantId: string
): Promise<{ error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Verify user has permission
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !(admin.permissions as Record<string, unknown>)?.products) {
      return { error: 'Not authorized' }
    }

    // Set all images to not primary
    await supabase
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', productId)
      .eq('tenant_id', tenantId)

    // Set this image as primary
    const { error } = await supabase
      .from('product_images')
      .update({ is_primary: true })
      .eq('id', imageId)
      .eq('tenant_id', tenantId)

    if (error) throw error

    // Revalidate product pages
    revalidatePath(`/stores/[slug]/admin/products`)
    revalidatePath(`/stores/[slug]/admin/products/${productId}`)
    revalidatePath(`/stores/[slug]/product/${productId}`)

    return { error: null }
  } catch (err) {
    console.error('Error setting primary image:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to set primary image'
    }
  }
}

/**
 * Reorder product images
 */
export async function reorderProductImages(
  productId: string,
  tenantId: string,
  imageIds: string[]
): Promise<{ error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Verify user has permission
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !(admin.permissions as Record<string, unknown>)?.products) {
      return { error: 'Not authorized' }
    }

    // Update display order for each image
    for (let i = 0; i < imageIds.length; i++) {
      await supabase
        .from('product_images')
        .update({ display_order: i })
        .eq('id', imageIds[i])
        .eq('product_id', productId)
        .eq('tenant_id', tenantId)
    }

    // Revalidate product pages
    revalidatePath(`/stores/[slug]/admin/products`)
    revalidatePath(`/stores/[slug]/admin/products/${productId}`)

    return { error: null }
  } catch (err) {
    console.error('Error reordering product images:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to reorder images'
    }
  }
}
