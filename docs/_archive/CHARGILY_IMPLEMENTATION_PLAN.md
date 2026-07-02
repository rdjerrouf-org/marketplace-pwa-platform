# Chargily Payment Integration - Implementation Game Plan

## Overview

This document outlines the implementation strategy for integrating Chargily Pay™ payment gateway into the marketplace PWA platform to support EDAHABIA and CIB card payments for Algerian customers.

## Research Summary

Based on GitHub and web research, here's what we found:

### Official Resources
- **Main Organization**: [Chargily GitHub](https://github.com/Chargily)
- **JavaScript Package**: [@chargily/chargily-pay](https://www.npmjs.com/package/@chargily/chargily-pay)
- **Next.js Package** (Legacy): [chargily-epay-next-js](https://github.com/Chargily/chargily-epay-next-js)
- **API Documentation**: [dev.chargily.com/pay-v2](https://dev.chargily.com/pay-v2/introduction)
- **React Package**: [chargily-epay-react-js](https://github.com/Chargily/chargily-epay-react-js)

### Supported Payment Methods
- ✅ **EDAHABIA** (Algérie Poste) - Primary for Algeria
- ✅ **CIB** (SATIM) - Interbank card
- 🔜 Visa/MasterCard (Coming soon)

### Developer Community
- Telegram community for support
- Active GitHub repositories with examples
- Developer dashboard at Chargily Pay Business

---

## Implementation Architecture

### 1. **Environment Setup**

**Required Credentials** (from Chargily Dashboard):
```env
# .env.local
CHARGILY_API_SECRET_KEY=test_sk_xxxxxxxxxxxxxxxxxxxxxxx  # Test mode key
CHARGILY_API_PUBLIC_KEY=test_pk_xxxxxxxxxxxxxxxxxxxxxxx  # For client-side (optional)
CHARGILY_MODE=test  # 'test' or 'live'
CHARGILY_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxxxxx  # For webhook verification
```

**Installation**:
```bash
npm install @chargily/chargily-pay
# or
pnpm add @chargily/chargily-pay
```

---

### 2. **Database Schema Updates**

**New Tables Needed**:

```sql
-- Payment transactions table
CREATE TABLE payment_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,

  -- Chargily checkout data
  checkout_id TEXT UNIQUE NOT NULL,
  payment_link_id TEXT,

  -- Transaction details
  amount INTEGER NOT NULL, -- Amount in cents (DZD)
  currency TEXT DEFAULT 'dzd',
  status TEXT NOT NULL, -- 'pending', 'paid', 'failed', 'expired', 'canceled'
  payment_method TEXT, -- 'edahabia', 'cib'

  -- Chargily metadata
  chargily_invoice_number TEXT,
  chargily_customer_id TEXT,

  -- Webhook data
  webhook_payload JSONB,
  webhook_signature TEXT,
  webhook_received_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  expired_at TIMESTAMPTZ
);

-- Add payment_transaction_id to orders table
ALTER TABLE orders
  ADD COLUMN payment_transaction_id UUID REFERENCES payment_transactions(id),
  ADD COLUMN payment_status TEXT DEFAULT 'pending'; -- 'pending', 'paid', 'failed'

-- Indexes for performance
CREATE INDEX idx_payment_transactions_order_id ON payment_transactions(order_id);
CREATE INDEX idx_payment_transactions_checkout_id ON payment_transactions(checkout_id);
CREATE INDEX idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX idx_orders_payment_status ON orders(payment_status);

-- RLS policies
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payment transactions"
  ON payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = payment_transactions.order_id
      AND orders.user_id = auth.uid()
    )
  );
```

**Migration File**: `supabase/migrations/20251218_add_payment_transactions.sql`

---

### 3. **Backend Implementation (Server Actions)**

#### File: `app/actions/payments.ts`

```typescript
'use server'

import { ChargilyClient } from '@chargily/chargily-pay'
import { createServerActionClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

const chargilyClient = new ChargilyClient({
  api_key: process.env.CHARGILY_API_SECRET_KEY!,
  mode: process.env.CHARGILY_MODE as 'test' | 'live',
})

/**
 * Create a Chargily checkout session for an order
 */
export async function createCheckoutSession(orderId: string) {
  const supabase = await createServerActionClient()

  // Get order details
  const { data: order, error } = await supabase
    .from('orders')
    .select(`
      *,
      tenant:tenants(slug, name, currency),
      order_items(quantity, unit_price, products(name, name_ar))
    `)
    .eq('id', orderId)
    .single()

  if (error || !order) {
    return { success: false, error: 'Order not found' }
  }

  // Create checkout with Chargily
  try {
    const checkout = await chargilyClient.createCheckout({
      amount: order.total_amount, // Already in cents
      currency: 'dzd',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${order.tenant.slug}/orders/${orderId}?payment=success`,
      failure_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${order.tenant.slug}/orders/${orderId}?payment=failed`,
      webhook_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/chargily`,
      description: `Commande #${order.order_number}`,
      locale: 'ar', // Arabic by default for Algeria
      metadata: {
        order_id: orderId,
        tenant_id: order.tenant_id,
        order_number: order.order_number,
      },
    })

    // Save transaction to database
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .insert({
        order_id: orderId,
        tenant_id: order.tenant_id,
        checkout_id: checkout.id,
        amount: order.total_amount,
        currency: 'dzd',
        status: 'pending',
        chargily_invoice_number: order.order_number,
      })
      .select()
      .single()

    // Update order with transaction
    await supabase
      .from('orders')
      .update({ payment_transaction_id: transaction.id })
      .eq('id', orderId)

    return {
      success: true,
      checkout_url: checkout.checkout_url,
      checkout_id: checkout.id,
    }
  } catch (error) {
    console.error('Chargily checkout creation failed:', error)
    return {
      success: false,
      error: 'Failed to create payment session'
    }
  }
}

/**
 * Check payment status
 */
export async function checkPaymentStatus(checkoutId: string) {
  try {
    const checkout = await chargilyClient.getCheckout(checkoutId)

    const supabase = await createServerActionClient()
    await supabase
      .from('payment_transactions')
      .update({
        status: checkout.status,
        payment_method: checkout.payment_method,
        paid_at: checkout.status === 'paid' ? new Date().toISOString() : null,
      })
      .eq('checkout_id', checkoutId)

    return { success: true, status: checkout.status }
  } catch (error) {
    return { success: false, error: 'Failed to check payment status' }
  }
}
```

---

### 4. **Webhook Handler (API Route)**

#### File: `app/api/webhooks/chargily/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { ChargilyClient } from '@chargily/chargily-pay'
import { createClient } from '@supabase/supabase-js'

const chargilyClient = new ChargilyClient({
  api_key: process.env.CHARGILY_API_SECRET_KEY!,
  mode: process.env.CHARGILY_MODE as 'test' | 'live',
})

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // Use service role for webhooks
)

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const rawBody = await request.text()
    const signature = request.headers.get('signature')

    // Verify webhook signature
    if (!chargilyClient.verifySignature(rawBody, signature)) {
      console.error('Invalid webhook signature')
      return NextResponse.json({ error: 'Invalid signature' }, { status: 403 })
    }

    const payload = JSON.parse(rawBody)
    const { type, data } = payload

    console.log('Chargily webhook received:', type, data)

    // Handle different webhook events
    switch (type) {
      case 'checkout.paid':
        await handleCheckoutPaid(data)
        break

      case 'checkout.failed':
        await handleCheckoutFailed(data)
        break

      case 'checkout.expired':
        await handleCheckoutExpired(data)
        break

      default:
        console.log('Unhandled webhook type:', type)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}

async function handleCheckoutPaid(data: any) {
  const { id: checkoutId, metadata } = data

  // Update transaction
  await supabaseAdmin
    .from('payment_transactions')
    .update({
      status: 'paid',
      payment_method: data.payment_method,
      paid_at: new Date().toISOString(),
      webhook_payload: data,
    })
    .eq('checkout_id', checkoutId)

  // Update order status
  await supabaseAdmin
    .from('orders')
    .update({
      payment_status: 'paid',
      status: 'confirmed', // Move to confirmed automatically on payment
    })
    .eq('id', metadata.order_id)

  // TODO: Send email notification to customer
  // TODO: Notify store admin

  console.log('Payment successful for order:', metadata.order_number)
}

async function handleCheckoutFailed(data: any) {
  const { id: checkoutId, metadata } = data

  await supabaseAdmin
    .from('payment_transactions')
    .update({
      status: 'failed',
      webhook_payload: data,
    })
    .eq('checkout_id', checkoutId)

  await supabaseAdmin
    .from('orders')
    .update({ payment_status: 'failed' })
    .eq('id', metadata.order_id)

  console.log('Payment failed for order:', metadata.order_number)
}

async function handleCheckoutExpired(data: any) {
  const { id: checkoutId, metadata } = data

  await supabaseAdmin
    .from('payment_transactions')
    .update({
      status: 'expired',
      expired_at: new Date().toISOString(),
      webhook_payload: data,
    })
    .eq('checkout_id', checkoutId)

  console.log('Payment expired for order:', metadata.order_number)
}
```

---

### 5. **Frontend Components**

#### Component: `components/shop/PaymentMethodSelector.tsx`

```typescript
'use client'

import { useState } from 'react'
import { CreditCard, Banknote } from 'lucide-react'

interface PaymentMethodSelectorProps {
  value: 'cash' | 'card'
  onChange: (value: 'cash' | 'card') => void
  locale: 'fr' | 'ar'
}

export function PaymentMethodSelector({ value, onChange, locale }: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-4">
      {/* Cash on Delivery */}
      <div
        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
          value === 'cash'
            ? 'border-green-600 bg-green-50'
            : 'border-gray-200 hover:border-green-300'
        }`}
        onClick={() => onChange('cash')}
      >
        <div className="flex items-center gap-3">
          <Banknote className="w-6 h-6 text-green-600" />
          <div>
            <h3 className="font-semibold">
              {locale === 'ar' ? 'الدفع عند الاستلام' : 'Paiement à la livraison'}
            </h3>
            <p className="text-sm text-gray-600">
              {locale === 'ar'
                ? 'ادفع نقداً عند استلام طلبك'
                : 'Payez en espèces à la réception'}
            </p>
          </div>
        </div>
      </div>

      {/* Card Payment (Chargily) */}
      <div
        className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
          value === 'card'
            ? 'border-blue-600 bg-blue-50'
            : 'border-gray-200 hover:border-blue-300'
        }`}
        onClick={() => onChange('card')}
      >
        <div className="flex items-center gap-3">
          <CreditCard className="w-6 h-6 text-blue-600" />
          <div>
            <h3 className="font-semibold">
              {locale === 'ar' ? 'الدفع بالبطاقة' : 'Paiement par carte'}
            </h3>
            <p className="text-sm text-gray-600">
              {locale === 'ar'
                ? 'EDAHABIA أو CIB'
                : 'EDAHABIA ou CIB'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
```

#### Update: `components/shop/CheckoutForm.tsx`

Add payment initiation after order creation:

```typescript
// After successful order creation
if (formData.payment_method === 'card') {
  // Redirect to Chargily payment
  const paymentResult = await createCheckoutSession(result.order.id)

  if (paymentResult.success) {
    // Redirect to Chargily hosted checkout page
    window.location.href = paymentResult.checkout_url
  } else {
    setErrors({ general: 'Failed to initialize payment' })
  }
} else {
  // Cash on delivery - go directly to order confirmation
  router.push(`/stores/${tenant.slug}/orders/${result.order.id}?success=true`)
}
```

---

### 6. **Order Status Page Updates**

#### File: `app/stores/[slug]/orders/[id]/page.tsx`

Add payment status display:

```typescript
// Check for payment status from URL params
const paymentStatus = searchParams.payment // 'success' | 'failed' | null

// Display payment status banner
{paymentStatus === 'success' && (
  <div className="bg-green-50 border-l-4 border-green-500 p-4 mb-6">
    <p className="text-green-800 font-medium">
      {locale === 'ar'
        ? '✅ تم الدفع بنجاح!'
        : '✅ Paiement réussi!'}
    </p>
  </div>
)}

{paymentStatus === 'failed' && (
  <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
    <p className="text-red-800 font-medium">
      {locale === 'ar'
        ? '❌ فشل الدفع. يرجى المحاولة مرة أخرى.'
        : '❌ Échec du paiement. Veuillez réessayer.'}
    </p>
    <button
      onClick={() => retryPayment(order.id)}
      className="mt-2 text-red-600 underline"
    >
      {locale === 'ar' ? 'إعادة المحاولة' : 'Réessayer'}
    </button>
  </div>
)}
```

---

## Implementation Phases

### Phase 1: Setup & Database (Week 1)
- [ ] Register Chargily developer account
- [ ] Get test API keys
- [ ] Install `@chargily/chargily-pay` package
- [ ] Create database migration for payment_transactions
- [ ] Set up environment variables

### Phase 2: Backend Infrastructure (Week 1-2)
- [ ] Create `app/actions/payments.ts` with server actions
- [ ] Implement `createCheckoutSession()`
- [ ] Implement `checkPaymentStatus()`
- [ ] Set up webhook endpoint `/api/webhooks/chargily/route.ts`
- [ ] Test webhook signature verification locally (use ngrok)

### Phase 3: Frontend Integration (Week 2)
- [ ] Create PaymentMethodSelector component
- [ ] Update CheckoutForm to support card payment
- [ ] Add payment flow to order creation
- [ ] Update order status page with payment status
- [ ] Add retry payment functionality

### Phase 4: Testing (Week 2-3)
- [ ] Test with Chargily test cards (provided in dashboard)
- [ ] Test EDAHABIA payment flow
- [ ] Test CIB payment flow
- [ ] Test webhook events (paid, failed, expired)
- [ ] Test payment retry
- [ ] Test order status updates

### Phase 5: Production Deployment (Week 3)
- [ ] Switch to production API keys
- [ ] Configure production webhook URL
- [ ] Set up monitoring and logging
- [ ] Document troubleshooting guide
- [ ] Train store admins on payment flow

---

## Testing Strategy

### Test Cards (from Chargily)
Chargily provides test card numbers in their dashboard for testing different scenarios:
- Successful payment
- Failed payment
- Expired session
- Declined transaction

### Local Webhook Testing
Use **ngrok** to expose local server to Chargily webhooks:
```bash
ngrok http 3000
# Use ngrok URL in Chargily dashboard webhook settings
# Example: https://abc123.ngrok.io/api/webhooks/chargily
```

### Test Checklist
- [ ] Create order with cash payment (existing flow)
- [ ] Create order with card payment
- [ ] Complete successful EDAHABIA payment
- [ ] Complete successful CIB payment
- [ ] Cancel payment midway
- [ ] Let payment session expire
- [ ] Retry failed payment
- [ ] Verify webhook signature
- [ ] Check order status updates
- [ ] Verify transaction records

---

## Security Considerations

1. **API Keys**: Never expose secret key in client-side code
2. **Webhook Verification**: Always verify webhook signatures
3. **Idempotency**: Handle duplicate webhook events gracefully
4. **Error Handling**: Log payment failures for debugging
5. **PCI Compliance**: Chargily handles card data (we never touch it)
6. **Audit Trail**: Keep webhook_payload for dispute resolution

---

## Cost Considerations

- **Transaction Fees**: Check Chargily pricing (typically 1.5% + fixed fee)
- **Test Mode**: Free unlimited testing
- **Production**: Charges apply per successful transaction

---

## Support & Resources

- **Documentation**: https://dev.chargily.com/pay-v2/introduction
- **GitHub Issues**: https://github.com/Chargily/chargily-pay-javascript/issues
- **Telegram Community**: Join Chargily developers group
- **Dashboard**: https://chargily.com/business/pay

---

## Success Metrics

After implementation, track:
- Payment success rate (target: >95%)
- Average payment completion time
- Card vs cash payment split
- Failed payment reasons
- Webhook delivery success rate

---

**Status**: 📋 Planning Phase
**Estimated Effort**: 2-3 weeks
**Priority**: High (enables online payments for Algeria market)
**Dependencies**: Working order system ✅, Database access ✅
**Next Step**: Register Chargily account and get test API keys

---

## Sources

- [Chargily GitHub Organization](https://github.com/Chargily)
- [Chargily Pay JavaScript Package](https://github.com/Chargily/chargily-pay-javascript)
- [@chargily/chargily-pay on npm](https://www.npmjs.com/package/@chargily/chargily-pay)
- [Chargily API Documentation](https://dev.chargily.com/pay-v2/introduction)
- [Chargily Next.js Package (Legacy)](https://github.com/Chargily/chargily-epay-next-js)
- [Chargily React.js Package](https://github.com/Chargily/chargily-epay-react-js)
- [Chargily for Business](https://chargily.com/business/pay)
