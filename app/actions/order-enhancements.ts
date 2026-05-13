'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Order Enhancements Server Actions
 *
 * Actions for order notes, refunds, and advanced order management.
 */

// ============================================================================
// Types
// ============================================================================

export interface OrderNote {
  id: string
  order_id: string
  tenant_id: string
  user_id: string
  note: string
  is_customer_visible: boolean
  created_at: string
  updated_at: string
  profiles?: {
    full_name: string | null
    email: string | null
  }
}

export interface OrderRefund {
  id: string
  order_id: string
  tenant_id: string
  refund_amount: number
  refund_reason: string
  refund_type: 'full' | 'partial'
  refunded_items: Array<{
    product_id: string
    product_name: string
    quantity: number
    unit_price: number
    refund_amount: number
  }> | null
  status: 'pending' | 'approved' | 'processed' | 'rejected'
  processed_by: string | null
  processed_at: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface OrderNoteInput {
  note: string
  is_customer_visible?: boolean
}

export interface OrderRefundInput {
  refund_amount: number
  refund_reason: string
  refund_type: 'full' | 'partial'
  refunded_items?: Array<{
    product_id: string
    product_name: string
    quantity: number
    unit_price: number
    refund_amount: number
  }>
  notes?: string
}

// ============================================================================
// Order Notes Actions
// ============================================================================

/**
 * Get all notes for an order
 */
export async function getOrderNotes(
  orderId: string,
  tenantId: string
): Promise<{ data: OrderNote[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    const { data: notes, error } = await supabase
      .from('order_notes')
      .select(`
        *,
        profiles:user_id (
          full_name,
          email
        )
      `)
      .eq('order_id', orderId)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (error) throw error

    return { data: notes as unknown as OrderNote[], error: null }
  } catch (err) {
    console.error('Error fetching order notes:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch order notes'
    }
  }
}

/**
 * Add a note to an order
 */
export async function addOrderNote(
  orderId: string,
  tenantId: string,
  input: OrderNoteInput
): Promise<{ data: OrderNote | null; error: string | null }> {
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

    if (!admin || !(admin.permissions as Record<string, unknown>)?.orders) {
      return { data: null, error: 'Not authorized' }
    }

    // Insert note
    const { data: note, error } = await supabase
      .from('order_notes')
      .insert({
        order_id: orderId,
        tenant_id: tenantId,
        user_id: user.id,
        note: input.note,
        is_customer_visible: input.is_customer_visible || false
      })
      .select(`
        *,
        profiles:user_id (
          full_name,
          email
        )
      `)
      .single()

    if (error) throw error

    // Revalidate order pages
    revalidatePath(`/stores/[slug]/admin/orders`)
    revalidatePath(`/stores/[slug]/admin/orders/${orderId}`)

    return { data: note as unknown as OrderNote, error: null }
  } catch (err) {
    console.error('Error adding order note:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to add order note'
    }
  }
}

/**
 * Update an order note
 */
export async function updateOrderNote(
  noteId: string,
  tenantId: string,
  input: Partial<OrderNoteInput>
): Promise<{ data: OrderNote | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Update note (can only update own notes via RLS)
    const { data: note, error } = await supabase
      .from('order_notes')
      .update({
        ...input,
        updated_at: new Date().toISOString()
      })
      .eq('id', noteId)
      .eq('user_id', user.id)
      .select(`
        *,
        profiles:user_id (
          full_name,
          email
        )
      `)
      .single()

    if (error) throw error

    // Revalidate order pages
    revalidatePath(`/stores/[slug]/admin/orders`)

    return { data: note as unknown as OrderNote, error: null }
  } catch (err) {
    console.error('Error updating order note:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update order note'
    }
  }
}

/**
 * Delete an order note
 */
export async function deleteOrderNote(
  noteId: string,
  tenantId: string
): Promise<{ error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { error: 'Not authenticated' }
    }

    // Delete note (can only delete own notes via RLS)
    const { error } = await supabase
      .from('order_notes')
      .delete()
      .eq('id', noteId)
      .eq('user_id', user.id)

    if (error) throw error

    // Revalidate order pages
    revalidatePath(`/stores/[slug]/admin/orders`)

    return { error: null }
  } catch (err) {
    console.error('Error deleting order note:', err)
    return {
      error: err instanceof Error ? err.message : 'Failed to delete order note'
    }
  }
}

// ============================================================================
// Order Refunds Actions
// ============================================================================

/**
 * Get all refunds for an order
 */
export async function getOrderRefunds(
  orderId: string,
  tenantId: string
): Promise<{ data: OrderRefund[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    const { data: refunds, error } = await supabase
      .from('order_refunds')
      .select('*')
      .eq('order_id', orderId)
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })

    if (error) throw error

    return { data: refunds as OrderRefund[], error: null }
  } catch (err) {
    console.error('Error fetching order refunds:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch order refunds'
    }
  }
}

/**
 * Create a refund request
 */
export async function createRefund(
  orderId: string,
  tenantId: string,
  input: OrderRefundInput
): Promise<{ data: OrderRefund | null; error: string | null }> {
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

    if (!admin || !(admin.permissions as Record<string, unknown>)?.orders) {
      return { data: null, error: 'Not authorized' }
    }

    // Verify order exists and belongs to tenant
    const { data: order } = await supabase
      .from('orders')
      .select('id, total, status')
      .eq('id', orderId)
      .eq('tenant_id', tenantId)
      .single()

    if (!order) {
      return { data: null, error: 'Order not found' }
    }

    // Validate refund amount
    if (input.refund_type === 'full') {
      if (input.refund_amount !== order.total) {
        return { data: null, error: 'Full refund amount must equal order total' }
      }
    } else if (input.refund_amount > order.total) {
      return { data: null, error: 'Refund amount cannot exceed order total' }
    }

    // Insert refund
    const { data: refund, error } = await supabase
      .from('order_refunds')
      .insert({
        order_id: orderId,
        tenant_id: tenantId,
        refund_amount: input.refund_amount,
        refund_reason: input.refund_reason,
        refund_type: input.refund_type,
        refunded_items: input.refunded_items || null,
        notes: input.notes || null,
        status: 'pending'
      })
      .select()
      .single()

    if (error) throw error

    // Revalidate order pages
    revalidatePath(`/stores/[slug]/admin/orders`)
    revalidatePath(`/stores/[slug]/admin/orders/${orderId}`)

    return { data: refund as OrderRefund, error: null }
  } catch (err) {
    console.error('Error creating refund:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to create refund'
    }
  }
}

/**
 * Update refund status
 */
export async function updateRefundStatus(
  refundId: string,
  tenantId: string,
  status: 'approved' | 'processed' | 'rejected',
  notes?: string
): Promise<{ data: OrderRefund | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has permission (orders or settings)
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !((admin.permissions as Record<string, unknown>)?.orders || (admin.permissions as Record<string, unknown>)?.settings)) {
      return { data: null, error: 'Not authorized' }
    }

    // Update refund
    const { data: refund, error } = await supabase
      .from('order_refunds')
      .update({
        status,
        processed_by: user.id,
        processed_at: new Date().toISOString(),
        notes: notes || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', refundId)
      .eq('tenant_id', tenantId)
      .select()
      .single()

    if (error) throw error

    // If refund is processed, could trigger payment refund here
    // (integration with Chargily or other payment gateway)

    // Revalidate order pages
    revalidatePath(`/stores/[slug]/admin/orders`)

    return { data: refund as OrderRefund, error: null }
  } catch (err) {
    console.error('Error updating refund status:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update refund status'
    }
  }
}

/**
 * Get order details with notes and refunds
 */
export async function getOrderWithEnhancements(
  orderId: string,
  tenantId: string
): Promise<{
  data: {
    order: any
    notes: OrderNote[]
    refunds: OrderRefund[]
  } | null
  error: string | null
}> {
  try {
    const supabase = await createServerActionClient()

    // Get order with items
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          id,
          product_id,
          quantity,
          unit_price,
          total_price,
          product_name
        )
      `)
      .eq('id', orderId)
      .eq('tenant_id', tenantId)
      .single()

    if (orderError) throw orderError

    // Get notes
    const { data: notes } = await getOrderNotes(orderId, tenantId)

    // Get refunds
    const { data: refunds } = await getOrderRefunds(orderId, tenantId)

    return {
      data: {
        order,
        notes: notes || [],
        refunds: refunds || []
      },
      error: null
    }
  } catch (err) {
    console.error('Error fetching order with enhancements:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch order details'
    }
  }
}
