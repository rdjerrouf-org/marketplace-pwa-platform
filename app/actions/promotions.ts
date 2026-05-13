'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Promotions & Discounts Server Actions
 *
 * CRUD operations for store promotional campaigns.
 * Includes discount codes, flash sales, and special offers.
 */

// ============================================================================
// Types
// ============================================================================

/**
 * Promotion Type
 */
export type PromotionType = 'percentage' | 'fixed' | 'buy_x_get_y' | 'free_shipping'

/**
 * Promotion Data Structure
 */
export interface Promotion {
  id: string
  tenant_id: string
  code: string
  name: string
  description: string | null
  type: PromotionType
  discount_value: number
  min_purchase_amount: number
  min_quantity: number
  max_uses: number | null
  max_uses_per_customer: number
  current_uses: number
  applicable_products: string[]
  applicable_categories: string[]
  excluded_products: string[]
  buy_quantity: number | null
  get_quantity: number | null
  get_discount_percentage: number | null
  starts_at: string
  ends_at: string | null
  is_active: boolean
  is_featured: boolean
  created_at: string
  updated_at: string
  created_by: string | null
}

/**
 * Promotion Input (for create/update)
 */
export interface PromotionInput {
  code: string
  name: string
  description?: string
  type: PromotionType
  discount_value: number
  min_purchase_amount?: number
  min_quantity?: number
  max_uses?: number | null
  max_uses_per_customer?: number
  applicable_products?: string[]
  applicable_categories?: string[]
  excluded_products?: string[]
  buy_quantity?: number | null
  get_quantity?: number | null
  get_discount_percentage?: number | null
  starts_at: string
  ends_at?: string | null
  is_active?: boolean
  is_featured?: boolean
}

/**
 * Promotion Usage Record
 */
export interface PromotionUsage {
  id: string
  promotion_id: string
  order_id: string
  user_id: string
  tenant_id: string
  discount_amount: number
  original_amount: number
  final_amount: number
  used_at: string
}

/**
 * Validation Result for Apply Promotion
 */
export interface PromotionValidation {
  valid: boolean
  promotion?: Promotion
  discount_amount?: number
  error?: string
}

// ============================================================================
// Server Actions
// ============================================================================

/**
 * Get All Promotions for Store
 *
 * @param tenantId - Store tenant ID
 * @param activeOnly - Filter to active promotions only
 * @returns Array of promotions or error
 */
export async function getPromotions(
  tenantId: string,
  activeOnly: boolean = false
): Promise<{ data: Promotion[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    let query = supabase
      .from('promotions')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query

    if (error) throw error

    return { data: data as Promotion[], error: null }
  } catch (err) {
    console.error('Error fetching promotions:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch promotions'
    }
  }
}

/**
 * Get Single Promotion by ID
 *
 * @param promotionId - Promotion ID
 * @param tenantId - Store tenant ID
 * @returns Promotion or error
 */
export async function getPromotion(
  promotionId: string,
  tenantId: string
): Promise<{ data: Promotion | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    const { data, error } = await supabase
      .from('promotions')
      .select('*')
      .eq('id', promotionId)
      .eq('tenant_id', tenantId)
      .single()

    if (error) throw error

    return { data: data as Promotion, error: null }
  } catch (err) {
    console.error('Error fetching promotion:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch promotion'
    }
  }
}

/**
 * Create New Promotion
 *
 * @param tenantId - Store tenant ID
 * @param input - Promotion data
 * @returns Created promotion or error
 */
export async function createPromotion(
  tenantId: string,
  input: PromotionInput
): Promise<{ data: Promotion | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has permission (products or settings)
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin) {
      return { data: null, error: 'Not authorized' }
    }

    const hasPermission = (admin.permissions as Record<string, unknown>)?.products || (admin.permissions as Record<string, unknown>)?.settings
    if (!hasPermission) {
      return { data: null, error: 'Insufficient permissions' }
    }

    // Validate code uniqueness
    const { data: existing } = await supabase
      .from('promotions')
      .select('id')
      .eq('tenant_id', tenantId)
      .eq('code', input.code.toUpperCase())
      .single()

    if (existing) {
      return { data: null, error: 'Promotion code already exists' }
    }

    // Create promotion
    const { data, error } = await supabase
      .from('promotions')
      .insert({
        tenant_id: tenantId,
        code: input.code.toUpperCase(),
        name: input.name,
        description: input.description || null,
        type: input.type,
        discount_value: input.discount_value,
        min_purchase_amount: input.min_purchase_amount || 0,
        min_quantity: input.min_quantity || 0,
        max_uses: input.max_uses || null,
        max_uses_per_customer: input.max_uses_per_customer || 1,
        applicable_products: input.applicable_products || [],
        applicable_categories: input.applicable_categories || [],
        excluded_products: input.excluded_products || [],
        buy_quantity: input.buy_quantity || null,
        get_quantity: input.get_quantity || null,
        get_discount_percentage: input.get_discount_percentage || null,
        starts_at: input.starts_at,
        ends_at: input.ends_at || null,
        is_active: input.is_active !== undefined ? input.is_active : true,
        is_featured: input.is_featured || false,
        created_by: user.id
      })
      .select()
      .single()

    if (error) throw error

    // Revalidate pages
    revalidatePath(`/stores/${tenantId}/admin/promotions`)
    revalidatePath(`/stores/${tenantId}/checkout`)

    return { data: data as Promotion, error: null }
  } catch (err) {
    console.error('Error creating promotion:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to create promotion'
    }
  }
}

/**
 * Update Existing Promotion
 *
 * @param promotionId - Promotion ID
 * @param tenantId - Store tenant ID
 * @param input - Updated promotion data
 * @returns Updated promotion or error
 */
export async function updatePromotion(
  promotionId: string,
  tenantId: string,
  input: Partial<PromotionInput>
): Promise<{ data: Promotion | null; error: string | null }> {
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

    if (!admin) {
      return { data: null, error: 'Not authorized' }
    }

    const hasPermission = (admin.permissions as Record<string, unknown>)?.products || (admin.permissions as Record<string, unknown>)?.settings
    if (!hasPermission) {
      return { data: null, error: 'Insufficient permissions' }
    }

    // If code is being changed, check uniqueness
    if (input.code) {
      const { data: existing } = await supabase
        .from('promotions')
        .select('id')
        .eq('tenant_id', tenantId)
        .eq('code', input.code.toUpperCase())
        .neq('id', promotionId)
        .single()

      if (existing) {
        return { data: null, error: 'Promotion code already exists' }
      }
    }

    // Build update object
    const updateData: any = {}
    if (input.code) updateData.code = input.code.toUpperCase()
    if (input.name) updateData.name = input.name
    if (input.description !== undefined) updateData.description = input.description
    if (input.type) updateData.type = input.type
    if (input.discount_value !== undefined) updateData.discount_value = input.discount_value
    if (input.min_purchase_amount !== undefined) updateData.min_purchase_amount = input.min_purchase_amount
    if (input.min_quantity !== undefined) updateData.min_quantity = input.min_quantity
    if (input.max_uses !== undefined) updateData.max_uses = input.max_uses
    if (input.max_uses_per_customer !== undefined) updateData.max_uses_per_customer = input.max_uses_per_customer
    if (input.applicable_products !== undefined) updateData.applicable_products = input.applicable_products
    if (input.applicable_categories !== undefined) updateData.applicable_categories = input.applicable_categories
    if (input.excluded_products !== undefined) updateData.excluded_products = input.excluded_products
    if (input.buy_quantity !== undefined) updateData.buy_quantity = input.buy_quantity
    if (input.get_quantity !== undefined) updateData.get_quantity = input.get_quantity
    if (input.get_discount_percentage !== undefined) updateData.get_discount_percentage = input.get_discount_percentage
    if (input.starts_at) updateData.starts_at = input.starts_at
    if (input.ends_at !== undefined) updateData.ends_at = input.ends_at
    if (input.is_active !== undefined) updateData.is_active = input.is_active
    if (input.is_featured !== undefined) updateData.is_featured = input.is_featured

    // Update promotion
    const { data, error } = await supabase
      .from('promotions')
      .update(updateData)
      .eq('id', promotionId)
      .eq('tenant_id', tenantId)
      .select()
      .single()

    if (error) throw error

    // Revalidate pages
    revalidatePath(`/stores/${tenantId}/admin/promotions`)
    revalidatePath(`/stores/${tenantId}/checkout`)

    return { data: data as Promotion, error: null }
  } catch (err) {
    console.error('Error updating promotion:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update promotion'
    }
  }
}

/**
 * Delete Promotion
 *
 * @param promotionId - Promotion ID
 * @param tenantId - Store tenant ID
 * @returns Success status or error
 */
export async function deletePromotion(
  promotionId: string,
  tenantId: string
): Promise<{ data: { success: boolean } | null; error: string | null }> {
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

    if (!admin) {
      return { data: null, error: 'Not authorized' }
    }

    const hasPermission = (admin.permissions as Record<string, unknown>)?.products || (admin.permissions as Record<string, unknown>)?.settings
    if (!hasPermission) {
      return { data: null, error: 'Insufficient permissions' }
    }

    // Delete promotion
    const { error } = await supabase
      .from('promotions')
      .delete()
      .eq('id', promotionId)
      .eq('tenant_id', tenantId)

    if (error) throw error

    // Revalidate pages
    revalidatePath(`/stores/${tenantId}/admin/promotions`)
    revalidatePath(`/stores/${tenantId}/checkout`)

    return { data: { success: true }, error: null }
  } catch (err) {
    console.error('Error deleting promotion:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to delete promotion'
    }
  }
}

/**
 * Validate Promotion Code
 *
 * Checks if a promotion code is valid for an order.
 *
 * @param code - Promotion code
 * @param tenantId - Store tenant ID
 * @param userId - Customer user ID
 * @param cartTotal - Order total before discount (DZD)
 * @param cartItems - Cart items for product/category validation
 * @returns Validation result with discount amount
 */
export async function validatePromotionCode(
  code: string,
  tenantId: string,
  userId: string,
  cartTotal: number,
  cartItems: Array<{ product_id: string; quantity: number; price: number }>
): Promise<PromotionValidation> {
  try {
    const supabase = await createServerActionClient()

    // Find promotion
    const { data: promotion, error: promoError } = await supabase
      .from('promotions')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('code', code.toUpperCase())
      .eq('is_active', true)
      .single()

    if (promoError || !promotion) {
      return { valid: false, error: 'Invalid promotion code' }
    }

    const promo = promotion as Promotion

    // Check if promotion has started
    if (new Date(promo.starts_at) > new Date()) {
      return { valid: false, error: 'Promotion has not started yet' }
    }

    // Check if promotion has ended
    if (promo.ends_at && new Date(promo.ends_at) < new Date()) {
      return { valid: false, error: 'Promotion has expired' }
    }

    // Check max total uses
    if (promo.max_uses !== null && promo.current_uses >= promo.max_uses) {
      return { valid: false, error: 'Promotion has reached maximum uses' }
    }

    // Check user's usage count
    const { count: userUsageCount } = await supabase
      .from('promotion_usages')
      .select('*', { count: 'exact', head: true })
      .eq('promotion_id', promo.id)
      .eq('user_id', userId)

    if (userUsageCount && userUsageCount >= promo.max_uses_per_customer) {
      return { valid: false, error: 'You have reached the maximum uses for this promotion' }
    }

    // Check minimum purchase amount
    if (cartTotal < promo.min_purchase_amount) {
      return {
        valid: false,
        error: `Minimum purchase of ${promo.min_purchase_amount} DZD required`
      }
    }

    // Check minimum quantity
    const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0)
    if (totalQuantity < promo.min_quantity) {
      return {
        valid: false,
        error: `Minimum ${promo.min_quantity} items required`
      }
    }

    // Calculate discount
    let discountAmount = 0

    if (promo.type === 'percentage') {
      discountAmount = Math.round((cartTotal * promo.discount_value) / 100)
    } else if (promo.type === 'fixed') {
      discountAmount = Math.min(promo.discount_value, cartTotal)
    } else if (promo.type === 'free_shipping') {
      // Will be handled in checkout
      discountAmount = 0
    } else if (promo.type === 'buy_x_get_y') {
      // Simplified: Not fully implemented in this version
      discountAmount = 0
    }

    return {
      valid: true,
      promotion: promo,
      discount_amount: discountAmount
    }
  } catch (err) {
    console.error('Error validating promotion:', err)
    return {
      valid: false,
      error: 'Failed to validate promotion code'
    }
  }
}

/**
 * Record Promotion Usage
 *
 * Called during order creation to track promotion usage.
 *
 * @param promotionId - Promotion ID
 * @param orderId - Order ID
 * @param userId - Customer user ID
 * @param tenantId - Store tenant ID
 * @param discountAmount - Discount applied (DZD)
 * @param originalAmount - Order total before discount (DZD)
 * @param finalAmount - Order total after discount (DZD)
 * @returns Success status or error
 */
export async function recordPromotionUsage(
  promotionId: string,
  orderId: string,
  userId: string,
  tenantId: string,
  discountAmount: number,
  originalAmount: number,
  finalAmount: number
): Promise<{ data: { success: boolean } | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    const { error } = await supabase
      .from('promotion_usages')
      .insert({
        promotion_id: promotionId,
        order_id: orderId,
        user_id: userId,
        tenant_id: tenantId,
        discount_amount: discountAmount,
        original_amount: originalAmount,
        final_amount: finalAmount
      })

    if (error) throw error

    return { data: { success: true }, error: null }
  } catch (err) {
    console.error('Error recording promotion usage:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to record promotion usage'
    }
  }
}

/**
 * Get Promotion Usage Statistics
 *
 * @param promotionId - Promotion ID
 * @param tenantId - Store tenant ID
 * @returns Usage statistics or error
 */
export async function getPromotionStats(
  promotionId: string,
  tenantId: string
): Promise<{
  data: {
    total_uses: number
    total_discount: number
    total_revenue: number
    unique_customers: number
  } | null
  error: string | null
}> {
  try {
    const supabase = await createServerActionClient()

    const { data: usages, error } = await supabase
      .from('promotion_usages')
      .select('discount_amount, final_amount, user_id')
      .eq('promotion_id', promotionId)
      .eq('tenant_id', tenantId)

    if (error) throw error

    const totalUses = usages?.length || 0
    const totalDiscount = usages?.reduce((sum, u) => sum + u.discount_amount, 0) || 0
    const totalRevenue = usages?.reduce((sum, u) => sum + u.final_amount, 0) || 0
    const uniqueCustomers = new Set(usages?.map(u => u.user_id)).size

    return {
      data: {
        total_uses: totalUses,
        total_discount: totalDiscount,
        total_revenue: totalRevenue,
        unique_customers: uniqueCustomers
      },
      error: null
    }
  } catch (err) {
    console.error('Error fetching promotion stats:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch promotion stats'
    }
  }
}
