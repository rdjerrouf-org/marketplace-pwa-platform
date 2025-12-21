-- Migration: Update orders table for payment integration

-- Add payment transaction reference
ALTER TABLE orders
  ADD COLUMN payment_transaction_id UUID REFERENCES payment_transactions(id) ON DELETE SET NULL;

-- Add Algeria-specific address fields (required for Chargily checkout)
ALTER TABLE orders
  ADD COLUMN wilaya TEXT,
  ADD COLUMN commune TEXT;

-- Add payment method tracking
ALTER TABLE orders
  ADD COLUMN payment_method TEXT DEFAULT 'cash'
    CHECK (payment_method IN ('cash', 'card'));

-- Create index on payment_transaction_id for quick lookups
CREATE INDEX idx_orders_payment_transaction ON orders(payment_transaction_id)
  WHERE payment_transaction_id IS NOT NULL;

-- Create index on payment_status for filtering
CREATE INDEX idx_orders_payment_status ON orders(payment_status);

-- Composite index for payment reconciliation
CREATE INDEX idx_orders_payment_reconciliation ON orders(tenant_id, payment_status, created_at DESC);

-- Add comments
COMMENT ON COLUMN orders.payment_transaction_id IS
  'Foreign key to payment_transactions table. Links order to its Chargily payment session.';

COMMENT ON COLUMN orders.wilaya IS
  'Algerian province (wilaya) for delivery address. Required for proper delivery zone matching.';

COMMENT ON COLUMN orders.commune IS
  'Algerian city/municipality (commune) within the wilaya. Used for precise delivery location.';

COMMENT ON COLUMN orders.payment_method IS
  'Payment method chosen by customer: cash (cash on delivery) or card (EDAHABIA/CIB via Chargily)';

-- Update existing orders to have default values
UPDATE orders
SET payment_method = 'cash'
WHERE payment_method IS NULL;

UPDATE orders
SET payment_status = 'pending'
WHERE payment_status IS NULL;
