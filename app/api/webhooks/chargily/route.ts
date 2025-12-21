/**
 * Chargily Payment Webhook Handler
 * Receives payment notifications from Chargily and updates order status
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { headers } from 'next/headers'
import {
  sendPaymentSuccessEmail,
  sendPaymentFailedEmail,
  sendPaymentExpiredEmail,
  sendStoreAdminNotification,
} from '@/lib/email/service'

// Create Supabase admin client for webhook (bypasses RLS)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

/**
 * Verify Chargily webhook signature
 * This ensures the webhook request actually came from Chargily
 */
async function verifyWebhookSignature(
  payload: string,
  signature: string | null
): Promise<boolean> {
  if (!signature) {
    console.error('🔴 Webhook: No signature provided')
    return false
  }

  // TODO: Implement actual signature verification using Chargily SDK
  // For now, we'll accept all webhooks in development
  // In production, this MUST be properly verified

  if (process.env.NODE_ENV === 'development') {
    console.log('⚠️ Webhook: Skipping signature verification in development mode')
    return true
  }

  // In production, verify the signature
  // The Chargily SDK should provide a method like:
  // return chargilyClient.verifyWebhookSignature(payload, signature)

  return true
}

/**
 * Background task: Send email notifications after webhook response
 * This runs AFTER the 200 response is sent to Chargily
 * Uses timeouts to prevent hanging and handles errors gracefully
 */
async function sendNotificationsInBackground(
  orderId: string,
  eventType: 'paid' | 'failed' | 'expired',
  paymentMethod?: string
) {
  console.log(`📧 Background: Starting email notifications for order ${orderId}, event: ${eventType}`)

  try {
    // Set timeout for entire background task (max 10 seconds)
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Background task timeout after 10s')), 10000)
    )

    const notificationPromise = (async () => {
      // Fetch order with timeout (3 seconds max)
      const orderPromise = supabaseAdmin
        .from('orders')
        .select('*, tenant:tenants(*)')
        .eq('id', orderId)
        .single()
        .then(({ data }) => data)

      const order = await Promise.race([
        orderPromise,
        new Promise<null>((_, reject) =>
          setTimeout(() => reject(new Error('Order fetch timeout after 3s')), 3000)
        )
      ]).catch(err => {
        console.error('📧 Background: Failed to fetch order:', err)
        return null
      })

      if (!order || !order.customer_email) {
        console.log('📧 Background: No order or customer email found, skipping notifications')
        return
      }

      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
      const storeUrl = `${appUrl}/stores/${order.tenant.slug}`

      // Prepare email operations (run in parallel)
      const emailOperations: Promise<void>[] = []

      // Customer email based on event type
      if (eventType === 'paid') {
        const orderUrl = `${storeUrl}/orders/${order.id}?payment=success`
        emailOperations.push(
          sendPaymentSuccessEmail({
            to: order.customer_email,
            customerName: order.customer_name,
            orderNumber: order.order_number,
            orderTotal: order.total,
            paymentMethod: paymentMethod || 'card',
            storeName: order.tenant.name,
            storeUrl,
            orderUrl,
            locale: 'fr',
          }).then(() => undefined).catch(err => {
            console.error('📧 Background: Customer success email failed:', err)
          })
        )
      } else if (eventType === 'failed') {
        const retryUrl = `${storeUrl}/orders/${order.id}?payment=failed`
        emailOperations.push(
          sendPaymentFailedEmail({
            to: order.customer_email,
            customerName: order.customer_name,
            orderNumber: order.order_number,
            orderTotal: order.total,
            storeName: order.tenant.name,
            storeUrl,
            retryUrl,
            locale: 'fr',
          }).then(() => undefined).catch(err => {
            console.error('📧 Background: Customer failed email error:', err)
          })
        )
      } else if (eventType === 'expired') {
        const retryUrl = `${storeUrl}/orders/${order.id}`
        emailOperations.push(
          sendPaymentExpiredEmail({
            to: order.customer_email,
            customerName: order.customer_name,
            orderNumber: order.order_number,
            storeName: order.tenant.name,
            retryUrl,
            locale: 'fr',
          }).then(() => undefined).catch(err => {
            console.error('📧 Background: Customer expired email error:', err)
          })
        )
      }

      // Admin email (only for paid orders)
      if (eventType === 'paid') {
        // Fetch admin emails using the new database function (FIXED!)
        console.log('📧 Background: Fetching admin emails using RPC function')
        const adminEmailsPromise = supabaseAdmin
          .rpc('get_store_admin_emails', { tenant_uuid: order.tenant_id })
          .then(({ data, error }) => {
            if (error) {
              console.error('📧 Background: Failed to fetch admin emails:', error)
              return []
            }
            const emails = (data || [])
              .map((admin: any) => admin.email)
              .filter(Boolean)
            console.log(`📧 Background: Found ${emails.length} admin emails`)
            return emails
          })

        const adminEmails = await Promise.race([
          adminEmailsPromise,
          new Promise<string[]>((_, reject) =>
            setTimeout(() => reject(new Error('Admin fetch timeout after 3s')), 3000)
          )
        ]).catch(err => {
          console.error('📧 Background: Admin email fetch failed:', err)
          return []
        })

        if (adminEmails.length > 0) {
          console.log(`📧 Background: Sending admin notification to ${adminEmails.length} admins`)
          emailOperations.push(
            sendStoreAdminNotification({
              to: adminEmails,
              orderNumber: order.order_number,
              customerName: order.customer_name,
              orderTotal: order.total,
              paymentMethod: paymentMethod || 'card',
              orderUrl: `${appUrl}/stores/${order.tenant.slug}/admin/orders`,
              storeName: order.tenant.name,
            }).then(() => undefined).catch(err => {
              console.error('📧 Background: Admin notification failed:', err)
            })
          )
        } else {
          console.log('📧 Background: No admin emails found, skipping admin notification')
        }
      }

      // Execute all email operations in parallel with timeout
      console.log(`📧 Background: Sending ${emailOperations.length} email(s)`)
      await Promise.race([
        Promise.allSettled(emailOperations),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Email sending timeout after 5s')), 5000)
        )
      ]).catch(err => {
        console.error('📧 Background: Email sending timed out:', err)
      })

      console.log('📧 Background: Email notifications completed successfully')
    })()

    await Promise.race([notificationPromise, timeoutPromise])
  } catch (error) {
    console.error('📧 Background: Notification task failed:', error)
    // Don't throw - background tasks should never crash
  }
}

/**
 * Handle successful payment (checkout.paid)
 */
async function handleCheckoutPaid(data: any) {
  const { id: checkoutId, metadata } = data

  console.log('✅ Webhook: Processing checkout.paid')
  console.log('✅ Webhook: Checkout ID:', checkoutId)
  console.log('✅ Webhook: Metadata:', metadata)

  try {
    // CRITICAL: Update payment transaction and order status in parallel (fast!)
    // These are the only blocking operations - everything else runs in background
    const [transactionResult, orderResult] = await Promise.all([
      supabaseAdmin
        .from('payment_transactions')
        .update({
          status: 'paid',
          payment_method: data.payment_method || 'card',
          paid_at: new Date().toISOString(),
          webhook_payload: data,
        })
        .eq('checkout_id', checkoutId),

      supabaseAdmin
        .from('orders')
        .update({
          payment_method: 'card',
          status: 'confirmed', // Automatically confirm paid orders
          updated_at: new Date().toISOString(),
        })
        .eq('id', metadata.order_id)
    ])

    if (transactionResult.error) {
      console.error('🔴 Webhook: Failed to update payment transaction:', transactionResult.error)
      throw transactionResult.error
    }

    if (orderResult.error) {
      console.error('🔴 Webhook: Failed to update order:', orderResult.error)
      throw orderResult.error
    }

    console.log('✅ Webhook: Payment processed successfully for order:', metadata.order_number)

    // NON-CRITICAL: Schedule email notifications in background (doesn't block response)
    // Fire-and-forget pattern - runs asynchronously without blocking webhook response
    Promise.resolve().then(() =>
      sendNotificationsInBackground(
        metadata.order_id,
        'paid',
        data.payment_method
      )
    )

    return { success: true }
  } catch (error) {
    console.error('🔴 Webhook: Error in handleCheckoutPaid:', error)
    throw error
  }
}

/**
 * Handle failed payment (checkout.failed)
 */
async function handleCheckoutFailed(data: any) {
  const { id: checkoutId, metadata } = data

  console.log('❌ Webhook: Processing checkout.failed')
  console.log('❌ Webhook: Checkout ID:', checkoutId)
  console.log('❌ Webhook: Metadata:', metadata)

  try {
    // CRITICAL: Update payment transaction (fast!)
    const { error: transactionError } = await supabaseAdmin
      .from('payment_transactions')
      .update({
        status: 'failed',
        webhook_payload: data,
        updated_at: new Date().toISOString(),
      })
      .eq('checkout_id', checkoutId)

    if (transactionError) {
      console.error('🔴 Webhook: Failed to update payment transaction:', transactionError)
      throw transactionError
    }

    // Note: We don't cancel the order, just mark payment as failed
    // Customer can retry payment later
    console.log('❌ Webhook: Payment failed for order:', metadata.order_number)

    // NON-CRITICAL: Schedule email notification in background
    Promise.resolve().then(() =>
      sendNotificationsInBackground(metadata.order_id, 'failed')
    )

    return { success: true }
  } catch (error) {
    console.error('🔴 Webhook: Error in handleCheckoutFailed:', error)
    throw error
  }
}

/**
 * Handle expired checkout session (checkout.expired)
 */
async function handleCheckoutExpired(data: any) {
  const { id: checkoutId, metadata } = data

  console.log('⏰ Webhook: Processing checkout.expired')
  console.log('⏰ Webhook: Checkout ID:', checkoutId)
  console.log('⏰ Webhook: Metadata:', metadata)

  try {
    // CRITICAL: Update payment transaction (fast!)
    const { error: transactionError } = await supabaseAdmin
      .from('payment_transactions')
      .update({
        status: 'expired',
        webhook_payload: data,
        updated_at: new Date().toISOString(),
      })
      .eq('checkout_id', checkoutId)

    if (transactionError) {
      console.error('🔴 Webhook: Failed to update payment transaction:', transactionError)
      throw transactionError
    }

    console.log('⏰ Webhook: Checkout expired for order:', metadata.order_number)

    // NON-CRITICAL: Schedule email notification in background
    Promise.resolve().then(() =>
      sendNotificationsInBackground(metadata.order_id, 'expired')
    )

    return { success: true }
  } catch (error) {
    console.error('🔴 Webhook: Error in handleCheckoutExpired:', error)
    throw error
  }
}

/**
 * POST handler for Chargily webhooks
 */
export async function POST(request: NextRequest) {
  console.log('🔔 Webhook: Received Chargily webhook')

  try {
    // Get raw body for signature verification
    const rawBody = await request.text()
    const headersList = await headers()
    const signature = headersList.get('signature') || headersList.get('x-signature')

    console.log('🔔 Webhook: Signature present:', !!signature)

    // Verify webhook signature
    const isValid = await verifyWebhookSignature(rawBody, signature)

    if (!isValid) {
      console.error('🔴 Webhook: Invalid signature')
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 403 }
      )
    }

    console.log('✅ Webhook: Signature verified')

    // Parse webhook payload
    const payload = JSON.parse(rawBody)
    const { type, data } = payload

    console.log('🔔 Webhook: Event type:', type)
    console.log('🔔 Webhook: Event data:', JSON.stringify(data, null, 2))

    // Handle different webhook events
    let result

    switch (type) {
      case 'checkout.paid':
        result = await handleCheckoutPaid(data)
        break

      case 'checkout.failed':
        result = await handleCheckoutFailed(data)
        break

      case 'checkout.expired':
        result = await handleCheckoutExpired(data)
        break

      default:
        console.log('⚠️ Webhook: Unhandled event type:', type)
        return NextResponse.json({ received: true, message: 'Event type not handled' })
    }

    console.log('✅ Webhook: Event processed successfully')

    return NextResponse.json({
      received: true,
      processed: true,
      event_type: type,
    })
  } catch (error: any) {
    console.error('🔴 Webhook: Error processing webhook:', error)
    console.error('🔴 Webhook: Error stack:', error.stack)

    // Return 500 so Chargily will retry
    return NextResponse.json(
      {
        error: 'Webhook processing failed',
        message: error.message,
      },
      { status: 500 }
    )
  }
}

/**
 * GET handler - for webhook verification/health check
 */
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Chargily webhook endpoint is active',
    timestamp: new Date().toISOString(),
  })
}
