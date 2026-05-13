'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Platform Financial Management Server Actions
 *
 * Actions for managing platform subscriptions, invoices, transactions, and revenue analytics.
 * Only accessible by platform administrators.
 */

// ============================================================================
// Types
// ============================================================================

export interface SubscriptionPlan {
  id: string
  name: string
  name_ar: string | null
  name_fr: string | null
  description: string | null
  description_ar: string | null
  description_fr: string | null
  monthly_price: number
  yearly_price: number | null
  max_products: number | null
  max_orders_per_month: number | null
  features: string[]
  is_active: boolean
  is_default: boolean
  display_order: number
  created_at: string
  updated_at: string
}

export interface StoreSubscription {
  id: string
  tenant_id: string
  plan_id: string
  billing_cycle: 'monthly' | 'yearly'
  start_date: string
  end_date: string
  next_billing_date: string
  amount: number
  currency: string
  status: 'active' | 'trial' | 'past_due' | 'cancelled' | 'expired'
  trial_end_date: string | null
  auto_renew: boolean
  last_payment_date: string | null
  last_payment_amount: number | null
  cancelled_at: string | null
  cancelled_by: string | null
  cancellation_reason: string | null
  notes: string | null
  created_at: string
  updated_at: string
  tenants?: {
    name: string
    slug: string
  }
  subscription_plans?: SubscriptionPlan
}

export interface PlatformInvoice {
  id: string
  invoice_number: string
  tenant_id: string
  subscription_id: string | null
  issue_date: string
  due_date: string
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  currency: string
  items: InvoiceItem[]
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
  paid_at: string | null
  paid_amount: number | null
  payment_method: string | null
  payment_reference: string | null
  notes: string | null
  internal_notes: string | null
  created_at: string
  updated_at: string
  tenants?: {
    name: string
    slug: string
  }
}

export interface InvoiceItem {
  description: string
  quantity: number
  unit_price: number
  total: number
}

export interface PlatformTransaction {
  id: string
  tenant_id: string
  invoice_id: string | null
  subscription_id: string | null
  transaction_type: 'subscription_payment' | 'one_time_payment' | 'refund' | 'credit' | 'adjustment'
  amount: number
  currency: string
  payment_method: string | null
  payment_reference: string | null
  payment_date: string
  status: 'pending' | 'completed' | 'failed' | 'refunded'
  description: string | null
  metadata: Record<string, any>
  created_at: string
  tenants?: {
    name: string
    slug: string
  }
}

export interface RevenueSummary {
  month: string
  active_stores: number
  transaction_count: number
  subscription_revenue: number
  one_time_revenue: number
  refund_amount: number
  total_revenue: number
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Check if user is a platform admin (global admin)
 */
async function isPlatformAdmin(): Promise<boolean> {
  const supabase = await createServerActionClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return false

  // Check if user has global admin profile (is_global_admin flag)
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_global_admin')
    .eq('id', user.id)
    .single()

  return profile?.is_global_admin === true
}

// ============================================================================
// Subscription Plans Actions
// ============================================================================

/**
 * Get all subscription plans
 */
export async function getSubscriptionPlans(): Promise<{
  data: SubscriptionPlan[] | null
  error: string | null
}> {
  try {
    const supabase = await createServerActionClient()

    const { data: plans, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .order('display_order', { ascending: true })

    if (error) throw error

    return { data: plans as SubscriptionPlan[], error: null }
  } catch (err) {
    console.error('Error fetching subscription plans:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch subscription plans'
    }
  }
}

/**
 * Create a new subscription plan
 */
export async function createSubscriptionPlan(
  input: Partial<SubscriptionPlan>
): Promise<{ data: SubscriptionPlan | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    const { data: plan, error } = await supabase
      .from('subscription_plans')
      .insert(input as any)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/financials')

    return { data: plan as SubscriptionPlan, error: null }
  } catch (err) {
    console.error('Error creating subscription plan:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to create subscription plan'
    }
  }
}

/**
 * Update a subscription plan
 */
export async function updateSubscriptionPlan(
  planId: string,
  input: Partial<SubscriptionPlan>
): Promise<{ data: SubscriptionPlan | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    const { data: plan, error } = await supabase
      .from('subscription_plans')
      .update({
        ...input,
        updated_at: new Date().toISOString()
      })
      .eq('id', planId)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/financials')

    return { data: plan as SubscriptionPlan, error: null }
  } catch (err) {
    console.error('Error updating subscription plan:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update subscription plan'
    }
  }
}

// ============================================================================
// Store Subscriptions Actions
// ============================================================================

/**
 * Get all store subscriptions
 */
export async function getStoreSubscriptions(
  filters?: {
    status?: string
    tenantId?: string
  }
): Promise<{ data: StoreSubscription[] | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    let query = supabase
      .from('store_subscriptions')
      .select(`
        *,
        tenants(name, slug),
        subscription_plans(*)
      `)
      .order('created_at', { ascending: false })

    if (filters?.status) {
      query = query.eq('status', filters.status)
    }

    if (filters?.tenantId) {
      query = query.eq('tenant_id', filters.tenantId)
    }

    const { data: subscriptions, error } = await query

    if (error) throw error

    return { data: subscriptions as StoreSubscription[], error: null }
  } catch (err) {
    console.error('Error fetching store subscriptions:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch store subscriptions'
    }
  }
}

/**
 * Get a single store subscription by ID
 */
export async function getStoreSubscription(
  subscriptionId: string
): Promise<{ data: StoreSubscription | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    const { data: subscription, error } = await supabase
      .from('store_subscriptions')
      .select(`
        *,
        tenants(name, slug),
        subscription_plans(*)
      `)
      .eq('id', subscriptionId)
      .single()

    if (error) throw error

    return { data: subscription as StoreSubscription, error: null }
  } catch (err) {
    console.error('Error fetching store subscription:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch store subscription'
    }
  }
}

/**
 * Create a new store subscription
 */
export async function createStoreSubscription(
  input: {
    tenant_id: string
    plan_id: string
    billing_cycle: 'monthly' | 'yearly'
    start_date: string
    amount: number
    status?: 'active' | 'trial'
  }
): Promise<{ data: StoreSubscription | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    // Calculate end date and next billing date
    const startDate = new Date(input.start_date)
    const endDate = new Date(startDate)
    const nextBillingDate = new Date(startDate)

    if (input.billing_cycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1)
      nextBillingDate.setMonth(nextBillingDate.getMonth() + 1)
    } else {
      endDate.setFullYear(endDate.getFullYear() + 1)
      nextBillingDate.setFullYear(nextBillingDate.getFullYear() + 1)
    }

    const { data: subscription, error } = await supabase
      .from('store_subscriptions')
      .insert({
        ...input,
        end_date: endDate.toISOString().split('T')[0],
        next_billing_date: nextBillingDate.toISOString().split('T')[0],
        status: input.status || 'active',
        auto_renew: true
      })
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/financials')

    return { data: subscription as StoreSubscription, error: null }
  } catch (err) {
    console.error('Error creating store subscription:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to create store subscription'
    }
  }
}

/**
 * Update a store subscription
 */
export async function updateStoreSubscription(
  subscriptionId: string,
  input: Partial<StoreSubscription>
): Promise<{ data: StoreSubscription | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    const { data: subscription, error } = await supabase
      .from('store_subscriptions')
      .update({
        ...input,
        updated_at: new Date().toISOString()
      })
      .eq('id', subscriptionId)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/financials')

    return { data: subscription as StoreSubscription, error: null }
  } catch (err) {
    console.error('Error updating store subscription:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to update store subscription'
    }
  }
}

/**
 * Cancel a store subscription
 */
export async function cancelStoreSubscription(
  subscriptionId: string,
  reason?: string
): Promise<{ success: boolean; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { success: false, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Not authenticated' }
    }

    const { error } = await supabase
      .from('store_subscriptions')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        cancelled_by: user.id,
        cancellation_reason: reason,
        auto_renew: false,
        updated_at: new Date().toISOString()
      })
      .eq('id', subscriptionId)

    if (error) throw error

    revalidatePath('/admin/financials')

    return { success: true, error: null }
  } catch (err) {
    console.error('Error cancelling subscription:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to cancel subscription'
    }
  }
}

// ============================================================================
// Platform Invoices Actions
// ============================================================================

/**
 * Get all platform invoices
 */
export async function getPlatformInvoices(
  filters?: {
    status?: string
    tenantId?: string
  }
): Promise<{ data: PlatformInvoice[] | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    let query = supabase
      .from('platform_invoices')
      .select(`
        *,
        tenants(name, slug)
      `)
      .order('created_at', { ascending: false })

    if (filters?.status) {
      query = query.eq('status', filters.status)
    }

    if (filters?.tenantId) {
      query = query.eq('tenant_id', filters.tenantId)
    }

    const { data: invoices, error } = await query

    if (error) throw error

    return { data: invoices as unknown as PlatformInvoice[], error: null }
  } catch (err) {
    console.error('Error fetching platform invoices:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch platform invoices'
    }
  }
}

/**
 * Get a single platform invoice by ID
 */
export async function getPlatformInvoice(
  invoiceId: string
): Promise<{ data: PlatformInvoice | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    const { data: invoice, error } = await supabase
      .from('platform_invoices')
      .select(`
        *,
        tenants(name, slug)
      `)
      .eq('id', invoiceId)
      .single()

    if (error) throw error

    return { data: invoice as unknown as PlatformInvoice, error: null }
  } catch (err) {
    console.error('Error fetching platform invoice:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch platform invoice'
    }
  }
}

/**
 * Create a new platform invoice
 */
export async function createPlatformInvoice(
  input: {
    tenant_id: string
    subscription_id?: string
    due_date: string
    items: InvoiceItem[]
    notes?: string
    internal_notes?: string
  }
): Promise<{ data: PlatformInvoice | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    // Calculate totals
    const subtotal = input.items.reduce((sum, item) => sum + item.total, 0)
    const taxAmount = 0 // Add tax calculation if needed
    const discountAmount = 0 // Add discount if needed
    const totalAmount = subtotal + taxAmount - discountAmount

    const { data: invoice, error } = await (supabase as any)
      .from('platform_invoices')
      .insert({
        tenant_id: input.tenant_id,
        subscription_id: input.subscription_id,
        issue_date: new Date().toISOString().split('T')[0],
        due_date: input.due_date,
        subtotal,
        tax_amount: taxAmount,
        discount_amount: discountAmount,
        total_amount: totalAmount,
        items: input.items,
        notes: input.notes,
        internal_notes: input.internal_notes,
        status: 'draft'
      })
      .select()
      .single()

    if (error) throw error

    revalidatePath('/admin/financials')

    return { data: invoice as unknown as PlatformInvoice, error: null }
  } catch (err) {
    console.error('Error creating platform invoice:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to create platform invoice'
    }
  }
}

/**
 * Mark an invoice as paid
 */
export async function markInvoiceAsPaid(
  invoiceId: string,
  paymentDetails: {
    payment_method: string
    payment_reference?: string
    paid_amount?: number
  }
): Promise<{ success: boolean; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { success: false, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    // Get invoice to determine paid amount
    const { data: invoice } = await supabase
      .from('platform_invoices')
      .select('total_amount')
      .eq('id', invoiceId)
      .single()

    if (!invoice) {
      return { success: false, error: 'Invoice not found' }
    }

    const { error } = await supabase
      .from('platform_invoices')
      .update({
        status: 'paid',
        paid_at: new Date().toISOString(),
        paid_amount: paymentDetails.paid_amount || invoice.total_amount,
        payment_method: paymentDetails.payment_method,
        payment_reference: paymentDetails.payment_reference,
        updated_at: new Date().toISOString()
      })
      .eq('id', invoiceId)

    if (error) throw error

    // Refresh materialized view
    await supabase.rpc('refresh_revenue_summary')

    revalidatePath('/admin/financials')

    return { success: true, error: null }
  } catch (err) {
    console.error('Error marking invoice as paid:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to mark invoice as paid'
    }
  }
}

// ============================================================================
// Platform Transactions Actions
// ============================================================================

/**
 * Get all platform transactions
 */
export async function getPlatformTransactions(
  filters?: {
    tenantId?: string
    transactionType?: string
    startDate?: string
    endDate?: string
  }
): Promise<{ data: PlatformTransaction[] | null; error: string | null }> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    let query = supabase
      .from('platform_transactions')
      .select(`
        *,
        tenants(name, slug)
      `)
      .order('payment_date', { ascending: false })

    if (filters?.tenantId) {
      query = query.eq('tenant_id', filters.tenantId)
    }

    if (filters?.transactionType) {
      query = query.eq('transaction_type', filters.transactionType)
    }

    if (filters?.startDate) {
      query = query.gte('payment_date', filters.startDate)
    }

    if (filters?.endDate) {
      query = query.lte('payment_date', filters.endDate)
    }

    const { data: transactions, error } = await query

    if (error) throw error

    return { data: transactions as PlatformTransaction[], error: null }
  } catch (err) {
    console.error('Error fetching platform transactions:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch platform transactions'
    }
  }
}

// ============================================================================
// Revenue Analytics Actions
// ============================================================================

/**
 * Get revenue summary
 */
export async function getRevenueSummary(): Promise<{
  data: RevenueSummary[] | null
  error: string | null
}> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    // Refresh materialized view first
    await supabase.rpc('refresh_revenue_summary')

    const { data: summary, error } = await supabase
      .from('platform_revenue_summary')
      .select('*')
      .order('month', { ascending: false })
      .limit(12) // Last 12 months

    if (error) throw error

    return { data: summary as RevenueSummary[], error: null }
  } catch (err) {
    console.error('Error fetching revenue summary:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch revenue summary'
    }
  }
}

/**
 * Get dashboard statistics
 */
export async function getDashboardStats(): Promise<{
  data: {
    totalRevenue: number
    monthlyRevenue: number
    activeSubscriptions: number
    totalStores: number
    pendingInvoices: number
    overdueInvoices: number
  } | null
  error: string | null
}> {
  try {
    if (!await isPlatformAdmin()) {
      return { data: null, error: 'Not authorized - platform admin access required' }
    }

    const supabase = await createServerActionClient()

    // Get total revenue
    const { data: totalRevenueData } = await supabase
      .from('platform_transactions')
      .select('amount')
      .eq('status', 'completed')

    const totalRevenue = totalRevenueData?.reduce((sum, t) => sum + t.amount, 0) || 0

    // Get monthly revenue (current month)
    const firstDayOfMonth = new Date()
    firstDayOfMonth.setDate(1)
    firstDayOfMonth.setHours(0, 0, 0, 0)

    const { data: monthlyRevenueData } = await supabase
      .from('platform_transactions')
      .select('amount')
      .eq('status', 'completed')
      .gte('payment_date', firstDayOfMonth.toISOString())

    const monthlyRevenue = monthlyRevenueData?.reduce((sum, t) => sum + t.amount, 0) || 0

    // Get active subscriptions count
    const { count: activeSubscriptions } = await supabase
      .from('store_subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active')

    // Get total stores count
    const { count: totalStores } = await supabase
      .from('tenants')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    // Get pending invoices count
    const { count: pendingInvoices } = await supabase
      .from('platform_invoices')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent')

    // Get overdue invoices count
    const today = new Date().toISOString().split('T')[0]
    const { count: overdueInvoices } = await supabase
      .from('platform_invoices')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'sent')
      .lt('due_date', today)

    return {
      data: {
        totalRevenue,
        monthlyRevenue,
        activeSubscriptions: activeSubscriptions || 0,
        totalStores: totalStores || 0,
        pendingInvoices: pendingInvoices || 0,
        overdueInvoices: overdueInvoices || 0
      },
      error: null
    }
  } catch (err) {
    console.error('Error fetching dashboard stats:', err)
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Failed to fetch dashboard stats'
    }
  }
}
