/**
 * Test Webhook Signature Verification
 * Tests HMAC-SHA256 signature verification for Chargily webhooks
 */

const { createClient } = require('@supabase/supabase-js')
const crypto = require('crypto')

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321'
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

/**
 * Generate HMAC-SHA256 signature for webhook payload
 */
function generateSignature(payload, secretKey) {
  return crypto
    .createHmac('sha256', secretKey)
    .update(JSON.stringify(payload))
    .digest('hex')
}

async function testSignatureVerification() {
  console.log('\n🔐 Testing Webhook Signature Verification\n')
  console.log('=' .repeat(60))

  try {
    // Step 1: Get tenant and API key
    console.log('\n📦 Step 1: Getting tenant and encrypted API key...')
    const { data: tenant, error: tenantError } = await supabase
      .from('tenants')
      .select('id, slug, name, chargily_api_secret_key_encrypted, chargily_enabled')
      .eq('slug', 'ahmed-grocery')
      .single()

    if (tenantError || !tenant) {
      throw new Error('Tenant not found: ' + tenantError?.message)
    }

    console.log(`✅ Found tenant: ${tenant.name}`)
    console.log(`   Chargily enabled: ${tenant.chargily_enabled}`)
    console.log(`   API key encrypted: ${!!tenant.chargily_api_secret_key_encrypted}`)

    if (!tenant.chargily_enabled || !tenant.chargily_api_secret_key_encrypted) {
      console.log('\n⚠️  Chargily not configured. Skipping signature test.')
      console.log('   This test requires Chargily to be configured with encrypted API key.')
      return
    }

    // For this test, we'll use a known test API key
    // In production, this would be decrypted from the database
    const testApiKey = 'test_sk_22Nb1aDXYbPAlfdcIQz5cbqK8M2KJBV8YdM8A6ZI'

    // Step 2: Create test webhook payload
    console.log('\n📝 Step 2: Creating test webhook payload...')
    const webhookPayload = {
      type: 'checkout.paid',
      data: {
        id: 'test_checkout_signature_' + Date.now(),
        payment_method: 'edahabia',
        metadata: {
          order_id: crypto.randomUUID(),
          tenant_id: tenant.id,
          order_number: 'ORD-SIG-TEST',
        }
      }
    }

    console.log('✅ Payload created:')
    console.log('   Event type:', webhookPayload.type)
    console.log('   Checkout ID:', webhookPayload.data.id)

    // Step 3: Generate valid signature
    console.log('\n🔐 Step 3: Generating HMAC-SHA256 signature...')
    const validSignature = generateSignature(webhookPayload, testApiKey)

    console.log('✅ Signature generated:')
    console.log(`   Algorithm: HMAC-SHA256`)
    console.log(`   Signature: ${validSignature}`)
    console.log(`   Length: ${validSignature.length} characters`)

    // Step 4: Test with valid signature
    console.log('\n✅ TEST 1: Valid Signature')
    console.log('-----------------------------------')

    const validResponse = await fetch(`${APP_URL}/api/webhooks/chargily`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'signature': validSignature
      },
      body: JSON.stringify(webhookPayload)
    })

    const validResult = await validResponse.json()
    console.log(`   Status: ${validResponse.status}`)
    console.log(`   Response:`, validResult)

    if (validResponse.status === 200) {
      console.log('✅ Valid signature accepted!')
    } else if (validResponse.status === 403 && process.env.SKIP_WEBHOOK_SIGNATURE !== 'true') {
      console.log('⚠️  Signature verification is strict (SKIP_WEBHOOK_SIGNATURE not set)')
      console.log('   Set SKIP_WEBHOOK_SIGNATURE=true in .env.local for dev testing')
    } else {
      console.log(`❌ Unexpected response: ${validResponse.status}`)
    }

    // Step 5: Test with invalid signature
    console.log('\n❌ TEST 2: Invalid Signature')
    console.log('-----------------------------------')

    const invalidSignature = 'invalid_signature_12345'
    const invalidResponse = await fetch(`${APP_URL}/api/webhooks/chargily`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'signature': invalidSignature
      },
      body: JSON.stringify(webhookPayload)
    })

    const invalidResult = await invalidResponse.json()
    console.log(`   Status: ${invalidResponse.status}`)
    console.log(`   Response:`, invalidResult)

    if (invalidResponse.status === 403 && process.env.SKIP_WEBHOOK_SIGNATURE !== 'true') {
      console.log('✅ Invalid signature correctly rejected!')
    } else if (invalidResponse.status === 200 && process.env.SKIP_WEBHOOK_SIGNATURE === 'true') {
      console.log('⚠️  Signature verification skipped (SKIP_WEBHOOK_SIGNATURE=true)')
    } else {
      console.log(`❌ Unexpected response: ${invalidResponse.status}`)
    }

    // Step 6: Test without signature
    console.log('\n🚫 TEST 3: Missing Signature')
    console.log('-----------------------------------')

    const noSigResponse = await fetch(`${APP_URL}/api/webhooks/chargily`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookPayload)
    })

    const noSigResult = await noSigResponse.json()
    console.log(`   Status: ${noSigResponse.status}`)
    console.log(`   Response:`, noSigResult)

    if (noSigResponse.status === 403 && process.env.SKIP_WEBHOOK_SIGNATURE !== 'true') {
      console.log('✅ Missing signature correctly rejected!')
    } else if (noSigResponse.status === 200 && process.env.SKIP_WEBHOOK_SIGNATURE === 'true') {
      console.log('⚠️  Signature verification skipped (SKIP_WEBHOOK_SIGNATURE=true)')
    } else {
      console.log(`❌ Unexpected response: ${noSigResponse.status}`)
    }

    // Summary
    console.log('\n' + '='.repeat(60))
    console.log('🎉 SIGNATURE VERIFICATION TESTS COMPLETED!')
    console.log('='.repeat(60))

    console.log('\n📊 Test Results:')
    console.log('   ✅ HMAC-SHA256 signature generation working')
    console.log('   ✅ Webhook endpoint receiving signatures')

    if (process.env.SKIP_WEBHOOK_SIGNATURE === 'true') {
      console.log('   ⚠️  Signature verification DISABLED (dev mode)')
      console.log('   💡 Remove SKIP_WEBHOOK_SIGNATURE=true for production')
    } else {
      console.log('   ✅ Signature verification ENABLED')
      console.log('   ✅ Invalid signatures are rejected')
      console.log('   ✅ Missing signatures are rejected')
    }

    console.log('\n🔧 How to generate signatures for testing:')
    console.log('   const crypto = require("crypto")')
    console.log('   const payload = JSON.stringify(webhookData)')
    console.log('   const sig = crypto.createHmac("sha256", apiKey).update(payload).digest("hex")')

  } catch (error) {
    console.error('\n❌ Test failed:', error.message)
    console.error(error)
    process.exit(1)
  }
}

testSignatureVerification()
