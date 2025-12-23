-- Migration: Add Order Notes and Refunds
-- Created: 2024-12-22
-- Description: Add order notes for internal comments and refund tracking

-- ============================================================================
-- Order Notes Table
-- ============================================================================

CREATE TABLE order_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  is_customer_visible BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Order Refunds Table
-- ============================================================================

CREATE TABLE order_refunds (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  refund_amount INTEGER NOT NULL CHECK (refund_amount > 0),
  refund_reason TEXT NOT NULL,
  refund_type VARCHAR(20) NOT NULL CHECK (refund_type IN ('full', 'partial')),
  refunded_items JSONB,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'processed', 'rejected')),
  processed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  processed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX idx_order_notes_order ON order_notes(order_id);
CREATE INDEX idx_order_notes_tenant ON order_notes(tenant_id);
CREATE INDEX idx_order_refunds_order ON order_refunds(order_id);
CREATE INDEX idx_order_refunds_tenant ON order_refunds(tenant_id);
CREATE INDEX idx_order_refunds_status ON order_refunds(status);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

ALTER TABLE order_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_refunds ENABLE ROW LEVEL SECURITY;

-- Order Notes Policies
CREATE POLICY "Store admins can view order notes"
  ON order_notes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_notes.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'orders' = 'true'
    )
  );

CREATE POLICY "Store admins can create order notes"
  ON order_notes FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_notes.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'orders' = 'true'
    )
  );

CREATE POLICY "Store admins can update their own order notes"
  ON order_notes FOR UPDATE
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_notes.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'orders' = 'true'
    )
  );

CREATE POLICY "Store admins can delete their own order notes"
  ON order_notes FOR DELETE
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_notes.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'orders' = 'true'
    )
  );

-- Order Refunds Policies
CREATE POLICY "Store admins can view order refunds"
  ON order_refunds FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_refunds.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'orders' = 'true'
    )
  );

CREATE POLICY "Store admins can create order refunds"
  ON order_refunds FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_refunds.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'orders' = 'true'
    )
  );

CREATE POLICY "Store admins can update order refunds"
  ON order_refunds FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = order_refunds.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND (
        store_admins.permissions->>'orders' = 'true'
        OR store_admins.permissions->>'settings' = 'true'
      )
    )
  );

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update timestamp trigger for order_notes
CREATE TRIGGER update_order_notes_updated_at
  BEFORE UPDATE ON order_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update timestamp trigger for order_refunds
CREATE TRIGGER update_order_refunds_updated_at
  BEFORE UPDATE ON order_refunds
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE order_notes IS 'Internal notes for orders (visible to store staff only)';
COMMENT ON TABLE order_refunds IS 'Refund requests and processing for orders';
COMMENT ON COLUMN order_notes.is_customer_visible IS 'Whether this note should be visible to the customer';
COMMENT ON COLUMN order_refunds.refund_type IS 'Type of refund: full (entire order) or partial (specific items)';
COMMENT ON COLUMN order_refunds.refunded_items IS 'JSONB array of items being refunded with quantities';
