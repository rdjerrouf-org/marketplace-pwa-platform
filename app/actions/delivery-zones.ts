'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const deliveryZoneSchema = z.object({
  tenant_id: z.string().uuid(),
  zone_name: z.string().min(1),
  zone_name_ar: z.string().nullable().optional(),
  zone_name_fr: z.string().nullable().optional(),
  wilaya_codes: z.array(z.string()).nullable().optional(),
  delivery_fee: z.number().int().min(0),
  free_delivery_threshold: z.number().int().min(0).nullable().optional(),
  min_order_amount: z.number().int().min(0).nullable().optional(),
  estimated_delivery_days: z.number().int().min(1).max(30),
  is_active: z.boolean(),
  description: z.string().nullable().optional(),
  description_ar: z.string().nullable().optional(),
  description_fr: z.string().nullable().optional(),
  tenant_slug: z.string()
})

const updateDeliveryZoneSchema = deliveryZoneSchema.extend({
  zone_id: z.string().uuid()
}).omit({ tenant_id: true })

const deleteDeliveryZoneSchema = z.object({
  zone_id: z.string().uuid(),
  tenant_slug: z.string()
})

export async function createDeliveryZone(input: z.infer<typeof deliveryZoneSchema>) {
  try {
    // Validate input
    const validated = deliveryZoneSchema.parse(input)

    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    // Check if user is authorized store admin for this tenant
    const { data: storeAdmin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('user_id', user.id)
      .eq('tenant_id', validated.tenant_id)
      .eq('is_active', true)
      .single()

    if (!storeAdmin || !(storeAdmin.permissions as Record<string, unknown>)?.settings) {
      return { success: false, error: 'Not authorized to manage delivery zones' }
    }

    // Create delivery zone
    const { error: insertError } = await supabase
      .from('delivery_zones')
      .insert({
        tenant_id: validated.tenant_id,
        zone_name: validated.zone_name,
        zone_name_ar: validated.zone_name_ar,
        zone_name_fr: validated.zone_name_fr,
        wilaya_codes: validated.wilaya_codes,
        delivery_fee: validated.delivery_fee,
        free_delivery_threshold: validated.free_delivery_threshold,
        min_order_amount: validated.min_order_amount,
        estimated_delivery_days: validated.estimated_delivery_days,
        is_active: validated.is_active,
        description: validated.description,
        description_ar: validated.description_ar,
        description_fr: validated.description_fr,
        priority: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

    if (insertError) {
      console.error('Error creating delivery zone:', insertError)
      return { success: false, error: 'Failed to create delivery zone' }
    }

    // Revalidate delivery zones page
    revalidatePath(`/stores/${validated.tenant_slug}/admin/delivery-zones`)
    revalidatePath(`/stores/${validated.tenant_slug}/checkout`)

    return { success: true }
  } catch (error) {
    console.error('Error in createDeliveryZone:', error)
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' }
    }
    return { success: false, error: 'An unexpected error occurred' }
  }
}

export async function updateDeliveryZone(input: z.infer<typeof updateDeliveryZoneSchema>) {
  try {
    // Validate input
    const validated = updateDeliveryZoneSchema.parse(input)

    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    // Get zone to verify tenant
    const { data: zone, error: zoneError } = await supabase
      .from('delivery_zones')
      .select('tenant_id')
      .eq('id', validated.zone_id)
      .single()

    if (zoneError || !zone) {
      return { success: false, error: 'Delivery zone not found' }
    }

    // Check if user is authorized store admin for this tenant
    const { data: storeAdmin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('user_id', user.id)
      .eq('tenant_id', zone.tenant_id)
      .eq('is_active', true)
      .single()

    if (!storeAdmin || !(storeAdmin.permissions as Record<string, unknown>)?.settings) {
      return { success: false, error: 'Not authorized to manage delivery zones' }
    }

    // Update delivery zone
    const { error: updateError } = await supabase
      .from('delivery_zones')
      .update({
        zone_name: validated.zone_name,
        zone_name_ar: validated.zone_name_ar,
        zone_name_fr: validated.zone_name_fr,
        wilaya_codes: validated.wilaya_codes,
        delivery_fee: validated.delivery_fee,
        free_delivery_threshold: validated.free_delivery_threshold,
        min_order_amount: validated.min_order_amount,
        estimated_delivery_days: validated.estimated_delivery_days,
        is_active: validated.is_active,
        description: validated.description,
        description_ar: validated.description_ar,
        description_fr: validated.description_fr,
        updated_at: new Date().toISOString()
      })
      .eq('id', validated.zone_id)

    if (updateError) {
      console.error('Error updating delivery zone:', updateError)
      return { success: false, error: 'Failed to update delivery zone' }
    }

    // Revalidate delivery zones page
    revalidatePath(`/stores/${validated.tenant_slug}/admin/delivery-zones`)
    revalidatePath(`/stores/${validated.tenant_slug}/checkout`)

    return { success: true }
  } catch (error) {
    console.error('Error in updateDeliveryZone:', error)
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' }
    }
    return { success: false, error: 'An unexpected error occurred' }
  }
}

export async function deleteDeliveryZone(input: z.infer<typeof deleteDeliveryZoneSchema>) {
  try {
    // Validate input
    const validated = deleteDeliveryZoneSchema.parse(input)

    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      return { success: false, error: 'Not authenticated' }
    }

    // Get zone to verify tenant
    const { data: zone, error: zoneError } = await supabase
      .from('delivery_zones')
      .select('tenant_id')
      .eq('id', validated.zone_id)
      .single()

    if (zoneError || !zone) {
      return { success: false, error: 'Delivery zone not found' }
    }

    // Check if user is authorized store admin for this tenant
    const { data: storeAdmin } = await supabase
      .from('store_admins')
      .select('permissions')
      .eq('user_id', user.id)
      .eq('tenant_id', zone.tenant_id)
      .eq('is_active', true)
      .single()

    if (!storeAdmin || !(storeAdmin.permissions as Record<string, unknown>)?.settings) {
      return { success: false, error: 'Not authorized to manage delivery zones' }
    }

    // Delete delivery zone
    const { error: deleteError } = await supabase
      .from('delivery_zones')
      .delete()
      .eq('id', validated.zone_id)

    if (deleteError) {
      console.error('Error deleting delivery zone:', deleteError)
      return { success: false, error: 'Failed to delete delivery zone' }
    }

    // Revalidate delivery zones page
    revalidatePath(`/stores/${validated.tenant_slug}/admin/delivery-zones`)
    revalidatePath(`/stores/${validated.tenant_slug}/checkout`)

    return { success: true }
  } catch (error) {
    console.error('Error in deleteDeliveryZone:', error)
    if (error instanceof z.ZodError) {
      return { success: false, error: 'Invalid input data' }
    }
    return { success: false, error: 'An unexpected error occurred' }
  }
}
