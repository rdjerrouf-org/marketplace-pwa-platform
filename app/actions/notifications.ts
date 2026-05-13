'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Notification Preferences Server Actions
 *
 * Actions for managing store notification preferences.
 */

// ============================================================================
// Types
// ============================================================================

export interface NotificationPreferences {
  id: string
  tenant_id: string

  // Email Notifications
  email_enabled: boolean
  email_address: string | null

  // Order Notifications
  notify_new_order: boolean
  notify_order_status_change: boolean
  notify_order_cancellation: boolean
  notify_payment_received: boolean

  // Inventory Notifications
  notify_low_stock: boolean
  low_stock_threshold: number
  notify_out_of_stock: boolean

  // Customer Notifications
  notify_new_customer: boolean
  notify_customer_review: boolean

  // Financial Notifications
  notify_daily_sales_summary: boolean
  notify_weekly_sales_summary: boolean
  notify_monthly_sales_summary: boolean
  daily_summary_time: string

  // SMS Notifications
  sms_enabled: boolean
  sms_phone: string | null
  sms_provider: string | null
  sms_notify_new_order: boolean
  sms_notify_urgent_orders: boolean

  // General Settings
  notification_language: string
  timezone: string

  created_at: string
  updated_at: string
}

export interface NotificationPreferencesInput {
  // Email Notifications
  email_enabled?: boolean
  email_address?: string

  // Order Notifications
  notify_new_order?: boolean
  notify_order_status_change?: boolean
  notify_order_cancellation?: boolean
  notify_payment_received?: boolean

  // Inventory Notifications
  notify_low_stock?: boolean
  low_stock_threshold?: number
  notify_out_of_stock?: boolean

  // Customer Notifications
  notify_new_customer?: boolean
  notify_customer_review?: boolean

  // Financial Notifications
  notify_daily_sales_summary?: boolean
  notify_weekly_sales_summary?: boolean
  notify_monthly_sales_summary?: boolean
  daily_summary_time?: string

  // SMS Notifications
  sms_enabled?: boolean
  sms_phone?: string
  sms_provider?: string
  sms_notify_new_order?: boolean
  sms_notify_urgent_orders?: boolean

  // General Settings
  notification_language?: string
  timezone?: string
}

export interface NotificationLog {
  id: string
  tenant_id: string
  notification_type: string
  channel: 'email' | 'sms' | 'push'
  recipient: string
  subject: string | null
  message: string
  status: 'pending' | 'sent' | 'failed' | 'bounced'
  error_message: string | null
  sent_at: string | null
  created_at: string
}

// ============================================================================
// Notification Preferences Actions
// ============================================================================

/**
 * Get notification preferences for a tenant
 */
export async function getNotificationPreferences(
  tenantId: string
): Promise<{ data: NotificationPreferences | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has access to this tenant
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions, role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin) {
      return { data: null, error: 'Not authorized' }
    }

    // Get preferences
    const { data: prefs, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('tenant_id', tenantId)
      .single()

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      throw error
    }

    // If no preferences exist, create default ones
    if (!prefs) {
      const { data: newPrefs, error: insertError } = await supabase
        .from('notification_preferences')
        .insert({ tenant_id: tenantId })
        .select()
        .single()

      if (insertError) throw insertError

      return { data: newPrefs as NotificationPreferences, error: null }
    }

    return { data: prefs as NotificationPreferences, error: null }
  } catch (err) {
    console.error('Error fetching notification preferences:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch notification preferences'
    }
  }
}

/**
 * Update notification preferences
 */
export async function updateNotificationPreferences(
  tenantId: string,
  input: NotificationPreferencesInput
): Promise<{ data: NotificationPreferences | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has permission (settings or owner)
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions, role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !((admin.permissions as Record<string, unknown>)?.settings || admin.role === 'owner')) {
      return { data: null, error: 'Not authorized - requires settings permission' }
    }

    // Update preferences
    const { data: prefs, error } = await supabase
      .from('notification_preferences')
      .update({
        ...input,
        updated_at: new Date().toISOString()
      })
      .eq('tenant_id', tenantId)
      .select()
      .single()

    if (error) throw error

    // Revalidate settings page
    revalidatePath(`/stores/[slug]/admin/settings`)

    return { data: prefs as NotificationPreferences, error: null }
  } catch (err) {
    console.error('Error updating notification preferences:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update notification preferences'
    }
  }
}

/**
 * Get notification logs for a tenant
 */
export async function getNotificationLogs(
  tenantId: string,
  limit: number = 50
): Promise<{ data: NotificationLog[] | null; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { data: null, error: 'Not authenticated' }
    }

    // Verify user has access to this tenant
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

    // Get logs
    const { data: logs, error } = await supabase
      .from('notification_logs')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) throw error

    return { data: logs as NotificationLog[], error: null }
  } catch (err) {
    console.error('Error fetching notification logs:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch notification logs'
    }
  }
}

/**
 * Test notification (send test email/SMS)
 */
export async function sendTestNotification(
  tenantId: string,
  channel: 'email' | 'sms'
): Promise<{ success: boolean; error: string | null }> {
  try {
    const supabase = await createServerActionClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { success: false, error: 'Not authenticated' }
    }

    // Verify user has permission
    const { data: admin } = await supabase
      .from('store_admins')
      .select('permissions, role')
      .eq('tenant_id', tenantId)
      .eq('user_id', user.id)
      .eq('is_active', true)
      .single()

    if (!admin || !((admin.permissions as Record<string, unknown>)?.settings || admin.role === 'owner')) {
      return { success: false, error: 'Not authorized' }
    }

    // Get preferences
    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('tenant_id', tenantId)
      .single()

    if (!prefs) {
      return { success: false, error: 'Notification preferences not found' }
    }

    // Validate channel settings
    if (channel === 'email' && (!prefs.email_enabled || !prefs.email_address)) {
      return { success: false, error: 'Email notifications not configured' }
    }

    if (channel === 'sms' && (!prefs.sms_enabled || !prefs.sms_phone)) {
      return { success: false, error: 'SMS notifications not configured' }
    }

    // Log the test notification
    await supabase
      .from('notification_logs')
      .insert({
        tenant_id: tenantId,
        notification_type: 'test',
        channel,
        recipient: (channel === 'email' ? prefs.email_address : prefs.sms_phone) ?? '',
        subject: 'Test Notification',
        message: 'This is a test notification from your store notification system.',
        status: 'sent',
        sent_at: new Date().toISOString()
      })

    // In a real implementation, you would send the actual email/SMS here
    // For now, we just log it

    return { success: true, error: null }
  } catch (err) {
    console.error('Error sending test notification:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to send test notification'
    }
  }
}
