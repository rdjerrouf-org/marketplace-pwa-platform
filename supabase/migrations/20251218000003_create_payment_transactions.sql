-- Migration: Create payment_transactions table
-- Tracks all Chargily payment attempts for audit and reconciliation

CREATE TABLE payment_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Relationships
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,

  -- Chargily checkout details
  checkout_id TEXT UNIQUE NOT NULL,
  checkout_url TEXT,

  -- Payment details (amounts in whole Dinars - no decimals used in Algeria)
  amount INTEGER NOT NULL, -- Amount in DZD (e.g., 1500)
  currency TEXT DEFAULT 'dzd',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'canceled')),
  payment_method TEXT CHECK (payment_method IN ('edahabia', 'cib', NULL)),

  -- Metadata
  invoice_number TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  description TEXT,

  -- Chargily metadata (for correlation)
  chargily_metadata JSONB,

  -- Webhook tracking
  webhook_received BOOLEAN DEFAULT false,
  webhook_payload JSONB,
  webhook_signature TEXT,
  webhook_received_at TIMESTAMPTZ,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ
);

-- Indexes for performance
CREATE INDEX idx_payment_transactions_order_id ON payment_transactions(order_id);
CREATE INDEX idx_payment_transactions_tenant_id ON payment_transactions(tenant_id);
CREATE INDEX idx_payment_transactions_checkout_id ON payment_transactions(checkout_id);
CREATE INDEX idx_payment_transactions_status ON payment_transactions(status);
CREATE INDEX idx_payment_transactions_created_at ON payment_transactions(created_at DESC);
CREATE INDEX idx_payment_transactions_tenant_status ON payment_transactions(tenant_id, status);

-- Composite index for store admin queries
CREATE INDEX idx_payment_transactions_management ON payment_transactions(tenant_id, status, created_at DESC);

-- Enable RLS
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Store admins can view their store's transactions
CREATE POLICY "Store admins can view their store transactions"
  ON payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = payment_transactions.tenant_id
      AND store_admins.user_id = auth.uid()
    )
  );

-- Users can view their own transactions
CREATE POLICY "Users can view their own payment transactions"
  ON payment_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = payment_transactions.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Service role can insert (used by server actions)
CREATE POLICY "Service role can manage transactions"
  ON payment_transactions FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- Add comments
COMMENT ON TABLE payment_transactions IS
  'Tracks all Chargily payment checkout sessions. Each record represents one payment attempt.';

COMMENT ON COLUMN payment_transactions.amount IS
  'Payment amount in whole DZD (no decimals). Algerian Dinar does not use centimes due to low currency value.';

COMMENT ON COLUMN payment_transactions.webhook_payload IS
  'Complete webhook payload from Chargily for audit and debugging';

-- Trigger to update updated_at timestamp
CREATE TRIGGER update_payment_transactions_updated_at
  BEFORE UPDATE ON payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
