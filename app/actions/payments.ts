'use server'

/**
 * Payment-related server actions
 * Handles Chargily payment configuration and checkout creation
 */

import { createServerActionClient } from '@/lib/supabase/server'
import { encrypt, decrypt } from '@/lib/encryption'
import { createChargilyClient, testChargilyConnection, validateApiKeyFormat } from '@/lib/chargily/client'
import { revalidatePath } from 'next/cache'

/**
 * Save Chargily payment settings for a store
 */
export async function saveChargilySettings(data: {
  tenantId: string
  apiSecretKey: string
  mode: 'test' | 'live'
  accountEmail: string
}) {
  const supabase = await createServerActionClient()

  try {
    // Validate API key format
    if (!validateApiKeyFormat(data.apiSecretKey, data.mode)) {
      return {
        success: false,
        error: `Invalid API key format for ${data.mode} mode. Key should start with ${data.mode}_sk_`,
      }
    }

    // Encrypt the API key before storing
    const encryptedKey = encrypt(data.apiSecretKey)

    // Test connection before saving
    const connectionTest = await testChargilyConnection(encryptedKey, data.mode)
    if (!connectionTest.success) {
      return {
        success: false,
        error: connectionTest.error || 'Failed to connect to Chargily. Please check your API key.',
      }
    }

    // Update tenant with Chargily settings
    const { error } = await supabase
      .from('tenants')
      .update({
        chargily_api_secret_key_encrypted: encryptedKey,
        chargily_mode: data.mode,
        chargily_account_email: data.accountEmail,
        chargily_enabled: true,
        chargily_configured_at: new Date().toISOString(),
        chargily_last_test_at: new Date().toISOString(),
        chargily_verified_at: new Date().toISOString(),
        online_payments_enabled: true,
      })
      .eq('id', data.tenantId)

    if (error) {
      console.error('Failed to save Chargily settings:', error)
      return {
        success: false,
        error: 'Failed to save payment settings. Please try again.',
      }
    }

    revalidatePath(`/stores/[slug]/admin/settings/payments`)

    return {
      success: true,
      message: 'Chargily payment settings saved successfully!',
    }
  } catch (error: any) {
    console.error('Error saving Chargily settings:', error)
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
    }
  }
}

/**
 * Test Chargily connection for a store
 */
export async function testChargilyConnectionAction(data: {
  apiSecretKey: string
  mode: 'test' | 'live'
}) {
  try {
    // Validate format first
    if (!validateApiKeyFormat(data.apiSecretKey, data.mode)) {
      return {
        success: false,
        error: `Invalid API key format for ${data.mode} mode`,
      }
    }

    // Encrypt and test
    const encryptedKey = encrypt(data.apiSecretKey)
    const result = await testChargilyConnection(encryptedKey, data.mode)

    return result
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Connection test failed',
    }
  }
}

/**
 * Get Chargily settings for a store (for display, returns mode and status only)
 */
export async function getChargilySettings(tenantId: string) {
  const supabase = await createServerActionClient()

  try {
    const { data, error } = await supabase
      .from('tenants')
      .select(
        'chargily_enabled, chargily_mode, chargily_account_email, chargily_configured_at, chargily_last_test_at, online_payments_enabled'
      )
      .eq('id', tenantId)
      .single()

    if (error) {
      return { success: false, error: 'Failed to fetch payment settings' }
    }

    return {
      success: true,
      data: {
        enabled: data.chargily_enabled || false,
        mode: (data.chargily_mode === 'live' ? 'live' : 'test') as 'test' | 'live',
        accountEmail: data.chargily_account_email || '',
        configuredAt: data.chargily_configured_at ?? undefined,
        lastTestAt: data.chargily_last_test_at ?? undefined,
        onlinePaymentsEnabled: data.online_payments_enabled || false,
      },
    }
  } catch (error) {
    return { success: false, error: 'An error occurred' }
  }
}

/**
 * Disable Chargily payments for a store
 */
export async function disableChargilyPayments(tenantId: string) {
  const supabase = await createServerActionClient()

  try {
    const { error } = await supabase
      .from('tenants')
      .update({
        chargily_enabled: false,
        online_payments_enabled: false,
      })
      .eq('id', tenantId)

    if (error) {
      return { success: false, error: 'Failed to disable payments' }
    }

    revalidatePath(`/stores/[slug]/admin/settings/payments`)

    return { success: true, message: 'Online payments disabled' }
  } catch (error) {
    return { success: false, error: 'An error occurred' }
  }
}

/**
 * Create a Chargily checkout session for an order
 * This will be used in Phase 2
 */
export async function createCheckoutSession(orderId: string) {
  const supabase = await createServerActionClient()

  try {
    // Get order details with tenant info
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        tenant:tenants(
          id,
          slug,
          name,
          chargily_api_secret_key_encrypted,
          chargily_mode,
          chargily_enabled
        )
      `)
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return { success: false, error: 'Order not found' }
    }

    // Check if Chargily is enabled for this tenant (tenant join may return null)
    if (!order.tenant || !order.tenant.chargily_enabled || !order.tenant.chargily_api_secret_key_encrypted) {
      return { success: false, error: 'Online payments not configured for this store' }
    }

    // Resolve chargily_mode — cast string | null to the expected union (default to 'test')
    const chargilyMode = (order.tenant.chargily_mode as 'test' | 'live' | undefined) ?? 'test'

    // Create Chargily client
    const chargilyClient = createChargilyClient(
      order.tenant.chargily_api_secret_key_encrypted,
      chargilyMode
    )

    // CRITICAL: Convert order total to cents (multiply by 100)
    const amountInCents = order.total * 100

    // Create checkout session
    const checkoutData = {
      amount: amountInCents, // Amount in cents!
      currency: 'dzd',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${order.tenant.slug}/orders/${orderId}?payment=success`,
      failure_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${order.tenant.slug}/orders/${orderId}?payment=failed`,
      webhook_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/chargily`,
      description: `Commande #${order.order_number}`,
      locale: 'ar', // Arabic by default
      metadata: {
        order_id: orderId,
        tenant_id: order.tenant_id ?? '',
        order_number: order.order_number,
      },
    }

    console.log('🔵 Chargily: Creating checkout with data:', JSON.stringify(checkoutData, null, 2))
    console.log('🔵 Chargily: Mode:', chargilyMode)
    console.log('🔵 Chargily: Order total:', order.total, '→ Amount in cents:', amountInCents)
    
    const checkout = await chargilyClient.createCheckout(checkoutData as any)

    // Save payment transaction
    const { error: transactionError } = await supabase
      .from('payment_transactions')
      .insert({
        order_id: orderId,
        tenant_id: order.tenant_id,
        checkout_id: checkout.id,
        checkout_url: checkout.checkout_url,
        amount: order.total, // Store as whole Dinars in DB
        currency: 'dzd',
        status: 'pending',
      })

    if (transactionError) {
      console.error('Failed to save payment transaction:', transactionError)
    }

    return {
      success: true,
      checkout_url: checkout.checkout_url,
      checkout_id: checkout.id,
    }
  } catch (error: any) {
    console.error('Failed to create checkout session:', error)
    return {
      success: false,
      error: error.message || 'Failed to create payment session',
    }
  }
}
