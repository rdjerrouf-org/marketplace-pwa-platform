# Chargily Webhook Testing Guide

## Overview

The webhook endpoint handles payment notifications from Chargily at:
```
POST /api/webhooks/chargily
```

## Local Testing Setup

### 1. Start Development Server

```bash
npm run dev
```

The webhook will be available at:
```
http://localhost:3000/api/webhooks/chargily
```

### 2. Expose Local Server with ngrok

Since Chargily needs to send webhooks to a public URL, use ngrok to expose your local server:

```bash
# Install ngrok (if not already installed)
# macOS: brew install ngrok
# Or download from: https://ngrok.com/download

# Start ngrok tunnel
ngrok http 3000
```

ngrok will provide a public URL like:
```
https://abc123.ngrok.io
```

Your webhook URL for Chargily dashboard:
```
https://abc123.ngrok.io/api/webhooks/chargily
```

### 3. Configure Webhook in Chargily Dashboard

1. Log in to [Chargily Business Dashboard](https://chargily.com/business/pay)
2. Go to **Settings** → **Webhooks**
3. Add webhook URL: `https://your-ngrok-url.ngrok.io/api/webhooks/chargily`
4. Select events to receive:
   - ✅ `checkout.paid`
   - ✅ `checkout.failed`
   - ✅ `checkout.expired`
5. Save webhook configuration

## Testing Webhook Events

### Test 1: Health Check (GET Request)

Verify the webhook endpoint is accessible:

```bash
curl http://localhost:3000/api/webhooks/chargily
```

Expected response:
```json
{
  "status": "ok",
  "message": "Chargily webhook endpoint is active",
  "timestamp": "2024-12-19T..."
}
```

### Test 2: Simulate checkout.paid Event

```bash
curl -X POST http://localhost:3000/api/webhooks/chargily \
  -H "Content-Type: application/json" \
  -H "signature: test-signature" \
  -d '{
    "type": "checkout.paid",
    "data": {
      "id": "checkout_test_123",
      "payment_method": "edahabia",
      "metadata": {
        "order_id": "YOUR_ORDER_ID",
        "tenant_id": "YOUR_TENANT_ID",
        "order_number": "ORD-001"
      }
    }
  }'
```

Expected response:
```json
{
  "received": true,
  "processed": true,
  "event_type": "checkout.paid"
}
```

### Test 3: Simulate checkout.failed Event

```bash
curl -X POST http://localhost:3000/api/webhooks/chargily \
  -H "Content-Type: application/json" \
  -H "signature: test-signature" \
  -d '{
    "type": "checkout.failed",
    "data": {
      "id": "checkout_test_123",
      "metadata": {
        "order_id": "YOUR_ORDER_ID",
        "tenant_id": "YOUR_TENANT_ID",
        "order_number": "ORD-001"
      }
    }
  }'
```

### Test 4: Simulate checkout.expired Event

```bash
curl -X POST http://localhost:3000/api/webhooks/chargily \
  -H "Content-Type: application/json" \
  -H "signature: test-signature" \
  -d '{
    "type": "checkout.expired",
    "data": {
      "id": "checkout_test_123",
      "metadata": {
        "order_id": "YOUR_ORDER_ID",
        "tenant_id": "YOUR_TENANT_ID",
        "order_number": "ORD-001"
      }
    }
  }'
```

## Monitoring Webhook Activity

### Server Logs

Watch the development server logs for webhook activity:

```bash
# Look for these log messages:
🔔 Webhook: Received Chargily webhook
✅ Webhook: Signature verified
✅ Webhook: Processing checkout.paid
✅ Webhook: Event processed successfully
```

### Database Verification

Check that webhook events update the database:

```bash
# Access Supabase Studio
supabase studio
# Or: http://localhost:54323

# Check payment_transactions table
SELECT
  id,
  checkout_id,
  status,
  payment_method,
  paid_at,
  created_at
FROM payment_transactions
ORDER BY created_at DESC
LIMIT 10;

# Check orders table
SELECT
  id,
  order_number,
  status,
  payment_method,
  total
FROM orders
ORDER BY created_at DESC
LIMIT 10;
```

## End-to-End Test Flow

### Complete Payment Flow Test

1. **Start local server**:
   ```bash
   npm run dev
   ```

2. **Start ngrok**:
   ```bash
   ngrok http 3000
   ```

3. **Configure Chargily webhook** with ngrok URL

4. **Create test order**:
   - Navigate to: `http://localhost:3000/stores/ahmed-grocery`
   - Add products to cart
   - Go to checkout
   - Fill in delivery information
   - Select **Card Payment**
   - Submit order

5. **Complete payment in Chargily**:
   - You'll be redirected to Chargily payment page
   - Use test card credentials (provided by Chargily)
   - Complete payment

6. **Verify webhook received**:
   - Check server logs for webhook event
   - Verify payment_transactions updated
   - Verify order status changed to "confirmed"

7. **Check customer view**:
   - Should redirect back to order page
   - Should show "Payment Successful" message
   - Order status should be "Confirmed"

## Troubleshooting

### Webhook Not Received

1. **Check ngrok is running**:
   ```bash
   curl https://your-ngrok-url.ngrok.io/api/webhooks/chargily
   ```

2. **Verify Chargily dashboard configuration**:
   - Webhook URL is correct
   - Events are enabled
   - Webhook is active

3. **Check firewall/network**:
   - ngrok tunnel is active
   - No firewall blocking requests

### Signature Verification Fails

In development mode, signature verification is skipped. For production:

1. Ensure `CHARGILY_WEBHOOK_SECRET` is in `.env.local`
2. Implement proper signature verification using Chargily SDK

### Database Not Updating

1. **Check Supabase is running**:
   ```bash
   supabase status
   ```

2. **Verify service role key**:
   - `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`
   - Key has admin permissions

3. **Check RLS policies**:
   - Service role bypasses RLS
   - No issues with table permissions

### Order Status Not Changing

1. **Verify checkout_id matches**:
   ```sql
   SELECT * FROM payment_transactions
   WHERE checkout_id = 'checkout_id_from_webhook';
   ```

2. **Check order_id in metadata**:
   - Webhook includes correct order_id
   - Order exists in database

3. **Review server logs**:
   - Look for error messages
   - Check SQL query errors

## Production Deployment

### Required Environment Variables

```bash
# .env.production
NEXT_PUBLIC_APP_URL=https://your-domain.com
SUPABASE_SERVICE_ROLE_KEY=your_production_service_role_key
# Add webhook secret when available from Chargily SDK
```

### Webhook URL Configuration

Production webhook URL:
```
https://your-domain.com/api/webhooks/chargily
```

### Security Considerations

1. **Always verify signatures in production**
2. **Use HTTPS only**
3. **Log all webhook events for auditing**
4. **Implement rate limiting**
5. **Monitor for suspicious activity**

## Webhook Event Reference

### checkout.paid

**When**: Payment successfully completed
**Updates**:
- `payment_transactions.status` → "paid"
- `payment_transactions.paid_at` → current timestamp
- `orders.status` → "confirmed"
- `orders.payment_method` → "card"

### checkout.failed

**When**: Payment failed or declined
**Updates**:
- `payment_transactions.status` → "failed"
- Order status unchanged (customer can retry)

### checkout.expired

**When**: Payment session expired (typically after 24 hours)
**Updates**:
- `payment_transactions.status` → "expired"
- `payment_transactions.expired_at` → current timestamp
- Order status unchanged

## Additional Resources

- [Chargily API Documentation](https://dev.chargily.com/pay-v2)
- [ngrok Documentation](https://ngrok.com/docs)
- [Supabase Webhooks Guide](https://supabase.com/docs/guides/database/webhooks)

---

**Last Updated**: December 19, 2024
**Phase**: 3 - Webhook Handler Implementation Complete
