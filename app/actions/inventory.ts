'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const adjustStockSchema = z.object({
  product_id: z.string().uuid(),
  quantity_change: z.number().int(),
  transaction_type: z.enum(['purchase', 'sale', 'return', 'adjustment', 'damage', 'expiry', 'transfer', 'restock']),
  reason: z.string(),
  notes: z.string().nullable().optional(),
  tenant_slug: z.string()
})

export async function adjustProductStock(input: z.infer<typeof adjustStockSchema>) {
  try {
    // Validate input
    const validated = adjustStockSchema.parse(input)

    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    // Get product to verify tenant and get current stock
    const { data: product, error: productError } = await supabase
      .from('products')
      .select('id, tenant_id, stock_quantity, name')
      .eq('id', validated.product_id)
      .single()

    if (productError || !product) {
      return { success: false, error: 'Product not found' }
    }

    // Check if user is authorized store admin for this tenant
    const { data: storeAdmin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('user_id', user.id)
      .eq('tenant_id', product.tenant_id ?? '')
      .eq('is_active', true)
      .single()

    if (!storeAdmin || !(storeAdmin.permissions as Record<string, unknown>)?.products) {
      return { success: false, error: 'Not authorized to manage inventory' }
    }

    // Calculate new stock quantity (stock_quantity is number | null in DB)
    const quantityBefore = product.stock_quantity ?? 0
    const quantityAfter = quantityBefore + validated.quantity_change

    // Start a transaction to update stock and log the change
    // Update product stock
    const { error: updateError } = await supabase
      .from('products')
      .update({
        stock_quantity: quantityAfter,
        updated_at: new Date().toISOString()
      })
      .eq('id', validated.product_id)

    if (updateError) {
      console.error('Error updating product stock:', updateError)
      return { success: false, error: 'Failed to update stock' }
    }

    // Create inventory transaction record
    const { error: transactionError } = await supabase
      .from('inventory_transactions')
      .insert({
        tenant_id: product.tenant_id ?? '',
        product_id: validated.product_id,
        transaction_type: validated.transaction_type,
        quantity_before: quantityBefore,
        quantity_change: validated.quantity_change,
        quantity_after: quantityAfter,
        reason: validated.reason,
        notes: validated.notes,
        user_id: user.id,
        created_by: user.id,
        created_at: new Date().toISOString()
      })

    if (transactionError) {
      console.error('Error creating inventory transaction:', transactionError)
      // Stock was already updated, but transaction log failed
      // This is not critical, so we still return success
    }

    // Revalidate inventory pages
    revalidatePath(`/stores/${validated.tenant_slug}/admin/inventory`)
    revalidatePath(`/stores/${validated.tenant_slug}/admin/products`)

    return {
      success: true,
      newStock: quantityAfter
    }
  } catch (error) {
    console.error('Error in adjustProductStock:', error)
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' }
    }
    return { success: false, error: 'An unexpected error occurred' }
  }
}

// Bulk stock adjustment (for future use)
const bulkAdjustStockSchema = z.object({
  adjustments: z.array(z.object({
    product_id: z.string().uuid(),
    quantity_change: z.number().int(),
    reason: z.string()
  })),
  transaction_type: z.enum(['adjustment', 'restock', 'damage', 'expiry']),
  tenant_slug: z.string()
})

export async function bulkAdjustProductStock(input: z.infer<typeof bulkAdjustStockSchema>) {
  try {
    const validated = bulkAdjustStockSchema.parse(input)
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    // Process each adjustment
    const results = await Promise.all(
      validated.adjustments.map(async (adjustment) => {
        return await adjustProductStock({
          product_id: adjustment.product_id,
          quantity_change: adjustment.quantity_change,
          transaction_type: validated.transaction_type,
          reason: adjustment.reason,
          notes: null,
          tenant_slug: validated.tenant_slug
        })
      })
    )

    const failures = results.filter(r => !r.success)

    if (failures.length > 0) {
      return {
        success: false,
        error: `${failures.length} adjustments failed`,
        failures
      }
    }

    return {
      success: true,
      adjusted: results.length
    }
  } catch (error) {
    console.error('Error in bulkAdjustProductStock:', error)
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' }
    }
    return { success: false, error: 'An unexpected error occurred' }
  }
}
