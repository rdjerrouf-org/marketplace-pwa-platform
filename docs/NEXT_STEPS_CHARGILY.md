# Next Steps: Chargily Payment Integration

## Status: Database Ready ✅

**Completed (Dec 18, 2024):**
- ✅ 4 database migrations applied successfully
- ✅ Currency conversion to INTEGER (whole Dinars)
- ✅ Chargily settings columns in `tenants` table
- ✅ `payment_transactions` table created
- ✅ Payment fields added to `orders` table
- ✅ RLS policies configured

**Database verification:**
```bash
# All monetary columns are now INTEGER
products.price = 120 (not 120.00)
orders.total = 1500 (not 1500.00)

# Chargily columns exist in tenants
chargily_api_secret_key_encrypted
chargily_mode
chargily_enabled
online_payments_enabled

# Payment transactions table ready
payment_transactions (22 columns)
```

---

## Implementation Roadmap

### Phase 1: Setup & Configuration (Day 1)

#### Step 1.1: Install Chargily SDK
```bash
npm install @chargily/chargily-pay
```

**Package**: https://www.npmjs.com/package/@chargily/chargily-pay
**GitHub**: https://github.com/Chargily/chargily-pay-node

#### Step 1.2: Create Encryption Utilities

**File**: `lib/encryption.ts`

```typescript
// AES-256-GCM encryption for storing Chargily API keys
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY!; // 32-byte key
const ALGORITHM = 'aes-256-gcm';

export function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'hex'), iv);

  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  // Format: iv:authTag:encrypted
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

export function decrypt(encryptedText: string): string {
  const [ivHex, authTagHex, encrypted] = encryptedText.split(':');

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}
```

**Environment Variable Required:**
```bash
# Add to .env.local
ENCRYPTION_KEY=<64-character-hex-string>

# Generate key:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

#### Step 1.3: Create Chargily Client Utility

**File**: `lib/chargily/client.ts`

```typescript
import { ChargilyClient } from '@chargily/chargily-pay';
import { decrypt } from '@/lib/encryption';

export function createChargilyClient(
  encryptedApiKey: string,
  mode: 'test' | 'live'
): ChargilyClient {
  const apiKey = decrypt(encryptedApiKey);

  return new ChargilyClient({
    api_key: apiKey,
    mode: mode,
  });
}

// Test connection
export async function testChargilyConnection(
  encryptedApiKey: string,
  mode: 'test' | 'live'
): Promise<{ success: boolean; error?: string }> {
  try {
    const client = createChargilyClient(encryptedApiKey, mode);

    // Test by fetching balance or creating a test checkout
    // (Chargily API specific - check their docs)

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

---

### Phase 2: Store Admin Settings Page (Day 1-2)

#### Step 2.1: Create Payment Settings Page

**File**: `app/stores/[slug]/admin/settings/payments/page.tsx`

```typescript
import { Metadata } from 'next';
import { createServerClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import PaymentSettingsForm from '@/components/store-admin/PaymentSettingsForm';

export const metadata: Metadata = {
  title: 'Payment Settings | Admin',
  description: 'Configure Chargily payment integration',
};

export default async function PaymentSettingsPage({
  params,
}: {
  params: { slug: string };
}) {
  const supabase = createServerClient();

  // Get tenant
  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .eq('slug', params.slug)
    .single();

  if (!tenant) redirect('/');

  // Check if user is store admin
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect(`/stores/${params.slug}/auth/signin`);

  const { data: isAdmin } = await supabase
    .from('store_admins')
    .select('id')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .single();

  if (!isAdmin) redirect(`/stores/${params.slug}`);

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Payment Settings</h1>

      <PaymentSettingsForm tenant={tenant} />
    </div>
  );
}
```

#### Step 2.2: Create Payment Settings Form Component

**File**: `components/store-admin/PaymentSettingsForm.tsx`

```typescript
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveChargilySettings, testChargilyConnection } from '@/app/actions/payments';

export default function PaymentSettingsForm({ tenant }: { tenant: any }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const [settings, setSettings] = useState({
    chargily_api_secret_key: '', // Plain text in form, encrypted on save
    chargily_account_email: tenant.chargily_account_email || '',
    chargily_mode: tenant.chargily_mode || 'test',
    chargily_enabled: tenant.chargily_enabled || false,
    online_payments_enabled: tenant.online_payments_enabled || false,
  });

  const handleTestConnection = async () => {
    if (!settings.chargily_api_secret_key) {
      setTestResult({ success: false, message: 'Please enter API key' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    const result = await testChargilyConnection({
      api_key: settings.chargily_api_secret_key,
      mode: settings.chargily_mode as 'test' | 'live',
      tenant_id: tenant.id,
    });

    setTestResult(result);
    setTesting(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const result = await saveChargilySettings({
      tenant_id: tenant.id,
      ...settings,
    });

    if (result.success) {
      router.refresh();
      alert('Settings saved successfully!');
    } else {
      alert(result.error || 'Failed to save settings');
    }

    setLoading(false);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Master switch */}
      <div className="bg-white p-6 rounded-lg shadow">
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={settings.online_payments_enabled}
            onChange={(e) => setSettings({ ...settings, online_payments_enabled: e.target.checked })}
            className="w-5 h-5"
          />
          <div>
            <div className="font-semibold">Enable Online Payments</div>
            <div className="text-sm text-gray-600">
              Allow customers to pay with EDAHABIA/CIB cards via Chargily
            </div>
          </div>
        </label>
      </div>

      {/* Chargily configuration */}
      <div className="bg-white p-6 rounded-lg shadow space-y-4">
        <h2 className="text-xl font-semibold">Chargily Configuration</h2>

        <div>
          <label className="block text-sm font-medium mb-2">
            Account Email
          </label>
          <input
            type="email"
            value={settings.chargily_account_email}
            onChange={(e) => setSettings({ ...settings, chargily_account_email: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
            placeholder="your-email@example.com"
          />
          <p className="text-sm text-gray-600 mt-1">
            Email associated with your Chargily account
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            API Secret Key
          </label>
          <input
            type="password"
            value={settings.chargily_api_secret_key}
            onChange={(e) => setSettings({ ...settings, chargily_api_secret_key: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
            placeholder="test_sk_... or live_sk_..."
          />
          <p className="text-sm text-gray-600 mt-1">
            Get this from your Chargily dashboard. It will be encrypted before storage.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Mode
          </label>
          <select
            value={settings.chargily_mode}
            onChange={(e) => setSettings({ ...settings, chargily_mode: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
          >
            <option value="test">Test Mode (Sandbox)</option>
            <option value="live">Live Mode (Production)</option>
          </select>
          <p className="text-sm text-gray-600 mt-1">
            Use Test mode for development, Live mode for real payments
          </p>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing || !settings.chargily_api_secret_key}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300"
          >
            {testing ? 'Testing...' : 'Test Connection'}
          </button>

          {testResult && (
            <div className={`px-4 py-2 rounded-lg ${testResult.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
              {testResult.message}
            </div>
          )}
        </div>
      </div>

      {/* Save button */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300"
        >
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
}
```

#### Step 2.3: Create Payment Server Actions

**File**: `app/actions/payments.ts`

```typescript
'use server';

import { createServerActionClient } from '@/lib/supabase/server';
import { encrypt, decrypt } from '@/lib/encryption';
import { testChargilyConnection as testConnection } from '@/lib/chargily/client';
import { revalidatePath } from 'next/cache';

export async function saveChargilySettings(data: {
  tenant_id: string;
  chargily_api_secret_key: string;
  chargily_account_email: string;
  chargily_mode: string;
  chargily_enabled: boolean;
  online_payments_enabled: boolean;
}) {
  try {
    const supabase = createServerActionClient();

    // Verify user is store admin
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: 'Unauthorized' };
    }

    const { data: isAdmin } = await supabase
      .from('store_admins')
      .select('id')
      .eq('tenant_id', data.tenant_id)
      .eq('user_id', user.id)
      .single();

    if (!isAdmin) {
      return { success: false, error: 'Unauthorized' };
    }

    // Encrypt API key
    const encryptedKey = encrypt(data.chargily_api_secret_key);

    // Update tenant
    const { error } = await supabase
      .from('tenants')
      .update({
        chargily_api_secret_key_encrypted: encryptedKey,
        chargily_account_email: data.chargily_account_email,
        chargily_mode: data.chargily_mode,
        chargily_enabled: data.chargily_enabled,
        online_payments_enabled: data.online_payments_enabled,
        chargily_configured_at: new Date().toISOString(),
      })
      .eq('id', data.tenant_id);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath(`/stores/[slug]/admin/settings/payments`);

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function testChargilyConnection(data: {
  api_key: string;
  mode: 'test' | 'live';
  tenant_id: string;
}) {
  try {
    const supabase = createServerActionClient();

    // Verify user is store admin
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, message: 'Unauthorized' };
    }

    const { data: isAdmin } = await supabase
      .from('store_admins')
      .select('id')
      .eq('tenant_id', data.tenant_id)
      .eq('user_id', user.id)
      .single();

    if (!isAdmin) {
      return { success: false, message: 'Unauthorized' };
    }

    // Test connection (implement based on Chargily API)
    const encrypted = encrypt(data.api_key);
    const result = await testConnection(encrypted, data.mode);

    if (result.success) {
      // Update last test timestamp
      await supabase
        .from('tenants')
        .update({ chargily_last_test_at: new Date().toISOString() })
        .eq('id', data.tenant_id);

      return { success: true, message: 'Connection successful! ✅' };
    }

    return { success: false, message: result.error || 'Connection failed' };
  } catch (error) {
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

---

### Phase 3: Checkout Payment Flow (Day 2-3)

#### Step 3.1: Update Checkout Page

**File**: `app/stores/[slug]/checkout/page.tsx`

Add payment method selection:

```typescript
// Add to existing checkout page
<div className="payment-method-section">
  <h3>Payment Method</h3>

  <label>
    <input type="radio" name="payment_method" value="cash" checked />
    Cash on Delivery
  </label>

  {tenant.online_payments_enabled && (
    <label>
      <input type="radio" name="payment_method" value="card" />
      Pay with Card (EDAHABIA/CIB)
    </label>
  )}
</div>
```

#### Step 3.2: Create Chargily Checkout Action

**File**: `app/actions/payments.ts` (add to existing file)

```typescript
export async function createChargilyCheckout(data: {
  order_id: string;
  tenant_id: string;
  amount: number; // In whole Dinars (e.g., 1500)
  customer_email: string;
  customer_phone: string;
}) {
  try {
    const supabase = createServerActionClient();

    // Get tenant Chargily settings
    const { data: tenant } = await supabase
      .from('tenants')
      .select('chargily_api_secret_key_encrypted, chargily_mode, chargily_enabled')
      .eq('id', data.tenant_id)
      .single();

    if (!tenant?.chargily_enabled || !tenant.chargily_api_secret_key_encrypted) {
      return { success: false, error: 'Online payments not enabled' };
    }

    // Create Chargily client
    const client = createChargilyClient(
      tenant.chargily_api_secret_key_encrypted,
      tenant.chargily_mode as 'test' | 'live'
    );

    // IMPORTANT: Convert to cents for Chargily API
    const amountInCents = data.amount * 100; // 1500 DZD → 150000 cents

    // Create checkout session
    const checkout = await client.createCheckout({
      amount: amountInCents,
      currency: 'dzd',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${tenant.slug}/orders/${data.order_id}?payment=success`,
      failure_url: `${process.env.NEXT_PUBLIC_APP_URL}/stores/${tenant.slug}/checkout?payment=failed`,
      webhook_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/webhooks/chargily`,
      description: `Order #${data.order_id.slice(0, 8)}`,
      customer_email: data.customer_email,
      metadata: {
        order_id: data.order_id,
        tenant_id: data.tenant_id,
      },
    });

    // Save payment transaction
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .insert({
        order_id: data.order_id,
        tenant_id: data.tenant_id,
        checkout_id: checkout.id,
        checkout_url: checkout.checkout_url,
        amount: data.amount, // Store in whole Dinars
        currency: 'dzd',
        status: 'pending',
        customer_email: data.customer_email,
        customer_phone: data.customer_phone,
        chargily_metadata: checkout,
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 min
      })
      .select()
      .single();

    // Link payment to order
    await supabase
      .from('orders')
      .update({ payment_transaction_id: transaction.id })
      .eq('id', data.order_id);

    return {
      success: true,
      checkout_url: checkout.checkout_url,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Payment creation failed'
    };
  }
}
```

---

### Phase 4: Webhook Handler (Day 3)

#### Step 4.1: Create Webhook Route

**File**: `app/api/webhooks/chargily/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const signature = request.headers.get('signature');

    // Verify webhook signature (Chargily-specific)
    // const isValid = verifyChargilySignature(payload, signature);
    // if (!isValid) {
    //   return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    // }

    const supabase = createServerClient();

    // Get payment transaction
    const { data: transaction } = await supabase
      .from('payment_transactions')
      .select('*')
      .eq('checkout_id', payload.id)
      .single();

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }

    // Update transaction based on payment status
    const updateData: any = {
      webhook_received: true,
      webhook_payload: payload,
      webhook_signature: signature,
      webhook_received_at: new Date().toISOString(),
    };

    if (payload.status === 'paid') {
      updateData.status = 'paid';
      updateData.paid_at = new Date().toISOString();
      updateData.payment_method = payload.payment_method; // edahabia or cib
    } else if (payload.status === 'failed') {
      updateData.status = 'failed';
    } else if (payload.status === 'expired') {
      updateData.status = 'expired';
    }

    await supabase
      .from('payment_transactions')
      .update(updateData)
      .eq('id', transaction.id);

    // Update order status
    if (payload.status === 'paid') {
      await supabase
        .from('orders')
        .update({ payment_status: 'paid' })
        .eq('id', transaction.order_id);
    } else if (payload.status === 'failed') {
      await supabase
        .from('orders')
        .update({ payment_status: 'failed' })
        .eq('id', transaction.order_id);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
```

---

## Testing Checklist

### Local Testing (Test Mode)

1. **Store Admin Setup**
   - [ ] Create Chargily test account at https://pay.chargily.com
   - [ ] Get test API key from dashboard
   - [ ] Navigate to `/stores/[slug]/admin/settings/payments`
   - [ ] Enter test API key and email
   - [ ] Click "Test Connection" - should succeed
   - [ ] Enable "Online Payments"
   - [ ] Save settings

2. **Checkout Flow**
   - [ ] Add products to cart
   - [ ] Go to checkout
   - [ ] Select "Pay with Card" payment method
   - [ ] Fill in delivery details (wilaya/commune required)
   - [ ] Submit order
   - [ ] Should redirect to Chargily checkout page
   - [ ] Complete test payment
   - [ ] Should redirect back to order confirmation

3. **Webhook Testing**
   - [ ] Install ngrok: `npm install -g ngrok`
   - [ ] Start ngrok: `ngrok http 3000`
   - [ ] Update webhook URL in Chargily dashboard to ngrok URL
   - [ ] Complete test payment
   - [ ] Verify webhook received in logs
   - [ ] Verify order status updated to "paid"
   - [ ] Verify payment_transactions record updated

4. **Database Verification**
   ```sql
   -- Check payment transaction
   SELECT * FROM payment_transactions WHERE order_id = '<order-id>';

   -- Should show:
   -- status = 'paid'
   -- paid_at = <timestamp>
   -- webhook_received = true

   -- Check order
   SELECT payment_status, payment_method FROM orders WHERE id = '<order-id>';

   -- Should show:
   -- payment_status = 'paid'
   -- payment_method = 'card'
   ```

---

## Environment Variables Needed

Add to `.env.local`:

```bash
# Encryption for API keys
ENCRYPTION_KEY=<64-char-hex-string-from-crypto-randomBytes>

# App URL for webhooks
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Existing variables
NEXT_PUBLIC_SUPABASE_URL=<your-url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
```

---

## Production Deployment

### Before Going Live

1. **Chargily Account**
   - [ ] Verify business with Chargily
   - [ ] Get live API keys
   - [ ] Set up webhook URL with SSL (https://)
   - [ ] Test in live mode with small amount

2. **Security**
   - [ ] Generate strong ENCRYPTION_KEY for production
   - [ ] Store in secure environment variables (not in code)
   - [ ] Enable webhook signature verification
   - [ ] Test RLS policies thoroughly

3. **Monitoring**
   - [ ] Set up error logging for webhook failures
   - [ ] Monitor payment_transactions table for issues
   - [ ] Alert on failed payments
   - [ ] Track payment success rate

---

## Important Notes

### Currency Conversion
```typescript
// ✅ CORRECT: Database storage (whole Dinars)
const orderTotal = 1500; // INTEGER in database

// ✅ CORRECT: Display to users
formatPrice(orderTotal); // "1,500 DZD"

// ✅ CORRECT: Chargily API call (cents)
const chargilyAmount = orderTotal * 100; // 150000 cents
await chargily.createCheckout({ amount: chargilyAmount });

// ❌ WRONG: Sending whole Dinars to Chargily
await chargily.createCheckout({ amount: orderTotal }); // This will charge 15 DZD instead of 1500 DZD!
```

### SaaS Model Reminder
- Platform owner does NOT process payments
- Each store owner manages their own Chargily account
- Payments go directly to store owner's Chargily account
- Platform fees collected separately (outside this app)

### Webhook Security
- Always verify webhook signatures in production
- Store webhook payload for debugging
- Handle idempotency (webhook may be sent multiple times)
- Return 200 OK quickly, process async if needed

---

## Support & Documentation

- **Chargily API Docs**: https://dev.chargily.com/pay-v2/api-reference
- **Node SDK**: https://github.com/Chargily/chargily-pay-node
- **Support**: support@chargily.com

---

## Summary

**Total Implementation Time**: 2-3 days

**Day 1:**
- Install packages
- Create encryption utilities
- Build payment settings page
- Test store admin configuration

**Day 2:**
- Implement checkout payment flow
- Create Chargily checkout action
- Test payment creation

**Day 3:**
- Implement webhook handler
- Test end-to-end payment flow
- Verify database updates

**Ready for Production:**
- Switch to live mode
- Deploy with secure environment variables
- Monitor payments

---

**Good luck tomorrow! 🚀**

The database is ready, and this guide has everything you need to complete the Chargily integration.
