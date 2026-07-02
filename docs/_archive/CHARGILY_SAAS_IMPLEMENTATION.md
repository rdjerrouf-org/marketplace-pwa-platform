# Chargily Payment Integration - SaaS Multi-Tenant Model

## Business Model Confirmed ✅

**Platform Owner (You):**
- Provide the software/platform
- Do NOT touch customer payments
- Charge store owners separately (outside the app)
- First online marketplace platform in Algeria 🇩🇿

**Store Owners:**
- Register their own Chargily accounts
- Collect customer payments directly
- Full control over their money
- Pay platform fees to you separately

**Customers:**
- Pay store owners directly via EDAHABIA/CIB
- Money goes straight to store owner's account
- Platform owner never touches the money

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│  CUSTOMER                                                │
│  Orders from "Ahmed's Store"                           │
└────────────────────┬─────────────────────────────────────┘
                     │
                     │ 1. Places order
                     ↓
┌──────────────────────────────────────────────────────────┐
│  YOUR PLATFORM (Marketplace PWA)                             │
│  - Displays products                                     │
│  - Manages cart & checkout                               │
│  - Uses Ahmed's Chargily API keys                        │
└────────────────────┬─────────────────────────────────────┘
                     │
                     │ 2. Creates checkout with
                     │    Ahmed's Chargily credentials
                     ↓
┌──────────────────────────────────────────────────────────┐
│  CHARGILY (Payment Gateway)                              │
│  - Customer pays via EDAHABIA/CIB                        │
│  - Money deposited to Ahmed's account                    │
│  - Sends webhook to your platform                        │
└────────────────────┬─────────────────────────────────────┘
                     │
                     │ 3. Money goes directly to
                     ↓
┌──────────────────────────────────────────────────────────┐
│  STORE OWNER (Ahmed)                                     │
│  - Receives payment in his Chargily account              │
│  - Fulfills order                                        │
│  - Pays YOU platform fee separately                      │
└──────────────────────────────────────────────────────────┘
                     │
                     │ 4. Platform subscription
                     │    (Bank transfer, Chargily, etc.)
                     ↓
┌──────────────────────────────────────────────────────────┐
│  YOU (Platform Owner)                                    │
│  - Receive platform fees                                 │
│  - Maintain and improve platform                         │
│  - Never touch customer payments                         │
└──────────────────────────────────────────────────────────┘
```

---

## Database Schema

### Update `tenants` table

```sql
-- Migration: 20251218_add_chargily_settings.sql

ALTER TABLE tenants
  -- Chargily API credentials (encrypted)
  ADD COLUMN chargily_api_secret_key_encrypted TEXT,

  -- Chargily settings
  ADD COLUMN chargily_mode TEXT DEFAULT 'test' CHECK (chargily_mode IN ('test', 'live')),
  ADD COLUMN chargily_enabled BOOLEAN DEFAULT false,

  -- Store owner info (for verification)
  ADD COLUMN chargily_account_email TEXT,
  ADD COLUMN chargily_verified_at TIMESTAMPTZ,

  -- Feature flags
  ADD COLUMN online_payments_enabled BOOLEAN DEFAULT false,

  -- Timestamps
  ADD COLUMN chargily_configured_at TIMESTAMPTZ,
  ADD COLUMN chargily_last_test_at TIMESTAMPTZ;

-- Add comment
COMMENT ON COLUMN tenants.chargily_api_secret_key_encrypted IS
  'Store owner Chargily API secret key (encrypted). Each store manages their own Chargily account.';

COMMENT ON COLUMN tenants.chargily_mode IS
  'Chargily mode: test (sandbox) or live (production). Store owner controls this.';
```

### Payment transactions table

```sql
-- Track all payment attempts for audit purposes
CREATE TABLE payment_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Relationships
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,

  -- Chargily checkout details
  checkout_id TEXT UNIQUE NOT NULL,
  checkout_url TEXT,

  -- Payment details
  amount INTEGER NOT NULL, -- Amount in cents (DZD)
  currency TEXT DEFAULT 'dzd',
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'paid', 'failed', 'expired', 'canceled'
  payment_method TEXT, -- 'edahabia', 'cib', null if not yet chosen

  -- Metadata
  invoice_number TEXT,
  customer_email TEXT,
  customer_phone TEXT,

  -- Webhook tracking
  webhook_received BOOLEAN DEFAULT false,
  webhook_payload JSONB,
  webhook_received_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

-- Indexes
CREATE INDEX idx_payment_transactions_order_id ON payment_transactions(order_id);
CREATE INDEX idx_payment_transactions_tenant_id ON payment_transactions(tenant_id);
CREATE INDEX idx_payment_transactions_checkout_id ON payment_transactions(checkout_id);
CREATE INDEX idx_payment_transactions_status ON payment_transactions(status);

-- RLS policies
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

-- Store admins can view their store's transactions
CREATE POLICY "Store admins can view their transactions"
  ON payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = payment_transactions.tenant_id
      AND store_admins.user_id = auth.uid()
    )
  );

-- Users can view their own transactions
CREATE POLICY "Users can view their own transactions"
  ON payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = payment_transactions.order_id
      AND orders.user_id = auth.uid()
    )
  );
```

### Update `orders` table

```sql
ALTER TABLE orders
  ADD COLUMN payment_transaction_id UUID REFERENCES payment_transactions(id),
  ADD COLUMN payment_status TEXT DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded'));

CREATE INDEX idx_orders_payment_status ON orders(payment_status);
```

---

## Implementation: Store Admin Settings

### Page: `app/stores/[slug]/admin/settings/payments/page.tsx`

```typescript
import { createServerClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { PaymentSettingsForm } from '@/components/store-admin/PaymentSettingsForm'

export default async function PaymentSettingsPage({ params }: any) {
  const { slug } = await params
  const supabase = await createServerClient()

  // Check if user is store admin
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect(`/stores/${slug}/auth/signin`)

  // Get tenant
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', slug)
    .single()

  // Verify user is admin of this store
  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .single()

  if (!storeAdmin) redirect(`/stores/${slug}`)

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Paramètres de Paiement</h1>

      <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
        <h3 className="font-bold text-blue-900">💡 Comment ça marche</h3>
        <ul className="mt-2 space-y-1 text-sm text-blue-800">
          <li>1. Créez un compte Chargily sur <a href="https://chargily.com" target="_blank" className="underline">chargily.com</a></li>
          <li>2. Obtenez votre clé API secrète depuis le tableau de bord</li>
          <li>3. Collez la clé ci-dessous</li>
          <li>4. Les paiements iront directement sur VOTRE compte Chargily</li>
        </ul>
      </div>

      <PaymentSettingsForm tenant={tenant} />
    </div>
  )
}
```

### Component: `components/store-admin/PaymentSettingsForm.tsx`

```typescript
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react'
import { updatePaymentSettings, testChargilyConnection } from '@/app/actions/store-settings'

export function PaymentSettingsForm({ tenant }: any) {
  const [showApiKey, setShowApiKey] = useState(false)
  const [testing, setTesting] = useState(false)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    chargily_enabled: tenant.chargily_enabled || false,
    chargily_api_secret_key: '', // Never show the stored key
    chargily_mode: tenant.chargily_mode || 'test',
    chargily_account_email: tenant.chargily_account_email || '',
  })

  const [testResult, setTestResult] = useState<{
    success: boolean
    message: string
  } | null>(null)

  const handleTest = async () => {
    if (!formData.chargily_api_secret_key) {
      setTestResult({ success: false, message: 'Veuillez entrer une clé API' })
      return
    }

    setTesting(true)
    setTestResult(null)

    try {
      const result = await testChargilyConnection({
        api_key: formData.chargily_api_secret_key,
        mode: formData.chargily_mode
      })

      setTestResult(result)
    } catch (error) {
      setTestResult({
        success: false,
        message: 'Erreur de connexion'
      })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      await updatePaymentSettings(tenant.id, formData)
      alert('Paramètres enregistrés avec succès!')
    } catch (error) {
      alert('Erreur lors de l\'enregistrement')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Enable/Disable Online Payments */}
      <div className="bg-white rounded-lg shadow p-6">
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.chargily_enabled}
            onChange={(e) => setFormData({ ...formData, chargily_enabled: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <span className="font-semibold">Activer les paiements en ligne</span>
            <p className="text-sm text-gray-600">
              Permettre aux clients de payer par carte EDAHABIA/CIB
            </p>
          </div>
        </label>
      </div>

      {/* Chargily Configuration */}
      <div className="bg-white rounded-lg shadow p-6 space-y-4">
        <h3 className="font-semibold text-lg">Configuration Chargily</h3>

        {/* Account Email */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Email du compte Chargily
          </label>
          <input
            type="email"
            value={formData.chargily_account_email}
            onChange={(e) => setFormData({ ...formData, chargily_account_email: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
            placeholder="votre@email.com"
          />
          <p className="text-xs text-gray-500 mt-1">
            L'email associé à votre compte Chargily
          </p>
        </div>

        {/* API Secret Key */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Clé API Secrète *
          </label>
          <div className="relative">
            <input
              type={showApiKey ? 'text' : 'password'}
              value={formData.chargily_api_secret_key}
              onChange={(e) => setFormData({ ...formData, chargily_api_secret_key: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg pr-12"
              placeholder="sk_test_xxxxxxxxxxxxxxxxxx"
            />
            <button
              type="button"
              onClick={() => setShowApiKey(!showApiKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Trouvez votre clé dans le tableau de bord Chargily
          </p>
        </div>

        {/* Mode */}
        <div>
          <label className="block text-sm font-medium mb-2">Mode</label>
          <select
            value={formData.chargily_mode}
            onChange={(e) => setFormData({ ...formData, chargily_mode: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
          >
            <option value="test">Test (Sandbox)</option>
            <option value="live">Production (Live)</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Utilisez "Test" pour les essais, "Production" pour les vrais paiements
          </p>
        </div>

        {/* Test Connection Button */}
        <Button
          type="button"
          onClick={handleTest}
          disabled={testing || !formData.chargily_api_secret_key}
          variant="outline"
          className="w-full"
        >
          {testing ? 'Test en cours...' : 'Tester la connexion'}
        </Button>

        {/* Test Result */}
        {testResult && (
          <div className={`p-4 rounded-lg flex items-start gap-3 ${
            testResult.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}>
            {testResult.success ? (
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 flex-shrink-0" />
            )}
            <p className="text-sm">{testResult.message}</p>
          </div>
        )}
      </div>

      {/* Save Button */}
      <Button
        type="submit"
        disabled={saving}
        className="w-full"
      >
        {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
      </Button>
    </form>
  )
}
```

---

## Implementation: Server Actions

### File: `app/actions/store-settings.ts`

```typescript
'use server'

import { createServerActionClient } from '@/lib/supabase/server'
import { ChargilyClient } from '@chargily/chargily-pay'
import { encrypt, decrypt } from '@/lib/encryption'

/**
 * Test Chargily API connection
 */
export async function testChargilyConnection({ api_key, mode }: {
  api_key: string
  mode: 'test' | 'live'
}) {
  try {
    const client = new ChargilyClient({ api_key, mode })

    // Try to list customers (lightweight API call)
    await client.listCustomers({ per_page: 1 })

    return {
      success: true,
      message: '✅ Connexion réussie! Votre clé API fonctionne correctement.'
    }
  } catch (error: any) {
    return {
      success: false,
      message: `❌ Erreur: ${error.message || 'Clé API invalide'}`
    }
  }
}

/**
 * Update payment settings for a store
 */
export async function updatePaymentSettings(tenantId: string, settings: any) {
  const supabase = await createServerActionClient()

  // Verify user is admin of this store
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: 'Not authenticated' }

  const { data: storeAdmin } = await supabase
    .from('store_admins')
    .select('*')
    .eq('tenant_id', tenantId)
    .eq('user_id', user.id)
    .single()

  if (!storeAdmin) {
    return { success: false, error: 'Not authorized' }
  }

  // Encrypt API key if provided
  const encryptedKey = settings.chargily_api_secret_key
    ? encrypt(settings.chargily_api_secret_key)
    : null

  // Update tenant settings
  const updateData: any = {
    chargily_enabled: settings.chargily_enabled,
    chargily_mode: settings.chargily_mode,
    chargily_account_email: settings.chargily_account_email,
    chargily_configured_at: new Date().toISOString(),
  }

  if (encryptedKey) {
    updateData.chargily_api_secret_key_encrypted = encryptedKey
  }

  const { error } = await supabase
    .from('tenants')
    .update(updateData)
    .eq('id', tenantId)

  if (error) {
    return { success: false, error: error.message }
  }

  return { success: true }
}
```

### File: `lib/encryption.ts`

```typescript
import crypto from 'crypto'

const ALGORITHM = 'aes-256-gcm'
const KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex') // 32 bytes

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16)
  const cipher = crypto.createCipheriv(ALGORITHM, KEY, iv)

  let encrypted = cipher.update(text, 'utf8', 'hex')
  encrypted += cipher.final('hex')

  const authTag = cipher.getAuthTag()

  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
}

export function decrypt(encrypted: string): string {
  const [ivHex, authTagHex, encryptedText] = encrypted.split(':')

  const iv = Buffer.from(ivHex, 'hex')
  const authTag = Buffer.from(authTagHex, 'hex')
  const decipher = crypto.createDecipheriv(ALGORITHM, KEY, iv)

  decipher.setAuthTag(authTag)

  let decrypted = decipher.update(encryptedText, 'hex', 'utf8')
  decrypted += decipher.final('utf8')

  return decrypted
}
```

**Add to `.env.local`:**
```env
# Generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
ENCRYPTION_KEY=your_64_character_hex_string_here
```

---

## Implementation: Payment Flow

### File: `app/actions/payments.ts`

```typescript
'use server'

import { ChargilyClient } from '@chargily/chargily-pay'
import { createServerActionClient } from '@/lib/supabase/server'
import { decrypt } from '@/lib/encryption'

/**
 * Create Chargily checkout session for an order
 * Uses the STORE OWNER's Chargily credentials, not platform owner's
 */
export async function createCheckoutSession(orderId: string) {
  const supabase = await createServerActionClient()

  // Get order with store details
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .select(`
      *,
      tenant:tenants(
        id,
        slug,
        name,
        chargily_enabled,
        chargily_api_secret_key_encrypted,
        chargily_mode
      )
    `)
    .eq('id', orderId)
    .single()

  if (orderError || !order) {
    return { success: false, error: 'Order not found' }
  }

  // Check if store has Chargily enabled
  if (!order.tenant.chargily_enabled) {
    return {
      success: false,
      error: 'Ce magasin n\'accepte pas encore les paiements en ligne'
    }
  }

  if (!order.tenant.chargily_api_secret_key_encrypted) {
    return {
      success: false,
      error: 'Le magasin n\'a pas configuré ses moyens de paiement'
    }
  }

  try {
    // Decrypt store owner's API key
    const apiKey = decrypt(order.tenant.chargily_api_secret_key_encrypted)

    // Create Chargily client with STORE OWNER's credentials
    const chargilyClient = new ChargilyClient({
      api_key: apiKey,
      mode: order.tenant.chargily_mode as 'test' | 'live'
    })

    // Create checkout
    const checkout = await chargilyClient.createCheckout({
      amount: order.total_amount, // Already in cents
      currency: 'dzd',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${order.tenant.slug}/orders/${orderId}?payment=success`,
      failure_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${order.tenant.slug}/orders/${orderId}?payment=failed`,
      webhook_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/chargily`,
      description: `Commande #${order.order_number}`,
      locale: 'ar', // Arabic for Algeria
      metadata: {
        order_id: orderId,
        tenant_id: order.tenant_id,
        order_number: order.order_number,
      },
    })

    // Save transaction record
    await supabase
      .from('payment_transactions')
      .insert({
        order_id: orderId,
        tenant_id: order.tenant_id,
        checkout_id: checkout.id,
        checkout_url: checkout.checkout_url,
        amount: order.total_amount,
        currency: 'dzd',
        status: 'pending',
        invoice_number: order.order_number,
        customer_email: order.customer_email,
        customer_phone: order.customer_phone,
      })

    return {
      success: true,
      checkout_url: checkout.checkout_url,
      checkout_id: checkout.id
    }
  } catch (error: any) {
    console.error('Chargily checkout creation failed:', error)
    return {
      success: false,
      error: 'Impossible de créer la session de paiement'
    }
  }
}
```

---

## Next Steps

### Phase 1: Setup (This Week)
1. ✅ Add encryption key to `.env.local`
2. ✅ Run database migrations
3. ✅ Install `@chargily/chargily-pay` package
4. ✅ Create encryption utilities

### Phase 2: Store Admin Interface (Week 1-2)
1. ✅ Build payment settings page
2. ✅ Implement API key management
3. ✅ Add connection testing
4. ✅ Store encrypted credentials

### Phase 3: Payment Flow (Week 2)
1. ✅ Update checkout form
2. ✅ Implement payment session creation
3. ✅ Add webhook handler
4. ✅ Test with sandbox

### Phase 4: Testing & Launch (Week 3)
1. ✅ Test with multiple stores
2. ✅ Verify money goes to correct accounts
3. ✅ Production deployment
4. ✅ Documentation for store owners

---

## Store Owner Onboarding Guide

Create a guide for new store owners:

### Step 1: Create Chargily Account
1. Visit https://chargily.com
2. Sign up with business email
3. Complete KYC verification
4. Get approved

### Step 2: Get API Keys
1. Log into Chargily dashboard
2. Go to Developer Settings
3. Copy your Secret Key (starts with `sk_test_` or `sk_live_`)

### Step 3: Configure in Platform
1. Go to Store Settings → Payments
2. Paste your API key
3. Choose mode (Test/Live)
4. Test connection
5. Enable online payments

### Step 4: Test Payment
1. Create a test order
2. Use Chargily test card
3. Verify money arrives in your account

---

## Security Notes

1. **API Keys**: Encrypted in database, never logged
2. **Money Flow**: Direct to store owner (you never touch it)
3. **Webhook Verification**: Signature validation required
4. **Compliance**: Each store owner handles their own compliance
5. **Audit Trail**: All transactions logged

---

**Status**: 📋 Ready to implement
**Model**: Model A - Store Owner Payments
**Your Involvement**: Zero payment processing
**Store Owner**: Full payment control

This is the cleanest SaaS model for Algeria! 🇩🇿🚀
