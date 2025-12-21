-- Test Failed Payment Flow
-- Creates test order and payment transaction for testing checkout.failed webhook

-- Create test order for failed payment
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
  '44444444-4444-4444-4444-444444444444',
  'ea3b9f03-62c7-4f16-9b5f-4dceae54cacf',
  NULL,
  'ORD-20251219-002',
  'Failed Payment Customer',
  '0555999888',
  'failed@example.com',
  '456 Failed Street, Algiers',
  'Alger',
  'Hussein Dey',
  2000,
  150,
  2150,
  'pending',
  'pending',
  'card',
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Create payment transaction for failed payment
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
  '55555555-5555-5555-5555-555555555555',
  '44444444-4444-4444-4444-444444444444',
  'ea3b9f03-62c7-4f16-9b5f-4dceae54cacf',
  'checkout_test_failed_67890',
  'https://pay.chargily.com/test/checkout_test_failed_67890',
  215000,
  'dzd',
  'pending',
  'failed@example.com',
  '0555999888',
  'Payment for order ORD-20251219-002',
  '{"order_id": "44444444-4444-4444-4444-444444444444", "tenant_id": "ea3b9f03-62c7-4f16-9b5f-4dceae54cacf", "order_number": "ORD-20251219-002"}'::jsonb,
  false,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO NOTHING;

-- Display created records
SELECT 'Failed Payment Order Created:' as message, id, order_number, total, status FROM orders WHERE id = '44444444-4444-4444-4444-444444444444';
SELECT 'Failed Payment Transaction Created:' as message, id, checkout_id, amount, status FROM payment_transactions WHERE id = '55555555-5555-5555-5555-555555555555';
