-- Test Payment Flow Setup Script
-- Creates test order and payment transaction for webhook testing

-- Create test order
INSERT INTO orders (
  id,
  tenant_id,
  user_id,
  order_number,
  customer_name,
  customer_phone,
  customer_email,
  delivery_address,
  wilaya,
  commune,
  subtotal,
  delivery_fee,
  total,
  status,
  payment_status,
  payment_method,
  created_at,
  updated_at
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  'ea3b9f03-62c7-4f16-9b5f-4dceae54cacf',
  NULL,
  'ORD-20251219-001',
  'Test Customer',
  '0555123456',
  'test@example.com',
  '123 Test Street, Algiers',
  'Alger',
  'Bab El Oued',
  1400,
  100,
  1500,
  'pending',
  'pending',
  'card',
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Create payment transaction
INSERT INTO payment_transactions (
  id,
  order_id,
  tenant_id,
  checkout_id,
  checkout_url,
  amount,
  currency,
  status,
  customer_email,
  customer_phone,
  description,
  chargily_metadata,
  webhook_received,
  created_at,
  updated_at
) VALUES (
  '33333333-3333-3333-3333-333333333333',
  '11111111-1111-1111-1111-111111111111',
  'ea3b9f03-62c7-4f16-9b5f-4dceae54cacf',
  'checkout_test_12345',
  'https://pay.chargily.com/test/checkout_test_12345',
  150000,
  'dzd',
  'pending',
  'test@example.com',
  '0555123456',
  'Payment for order ORD-20251219-001',
  '{"order_id": "11111111-1111-1111-1111-111111111111", "tenant_id": "ea3b9f03-62c7-4f16-9b5f-4dceae54cacf", "order_number": "ORD-20251219-001"}'::jsonb,
  false,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Display created records
SELECT 'Order Created:' as message, id, order_number, total, status FROM orders WHERE id = '11111111-1111-1111-1111-111111111111';
SELECT 'Payment Transaction Created:' as message, id, checkout_id, amount, status FROM payment_transactions WHERE id = '33333333-3333-3333-3333-333333333333';
