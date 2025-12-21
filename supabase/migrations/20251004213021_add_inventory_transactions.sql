-- Create inventory_transactions table for audit trail and stock tracking
CREATE TABLE IF NOT EXISTS inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,

  -- Transaction details
  transaction_type VARCHAR(50) NOT NULL CHECK (
    transaction_type IN (
      'purchase', 'sale', 'return', 'adjustment',
      'damage', 'expiry', 'transfer', 'restock'
    )
  ),

  -- Quantity changes
  quantity_before INTEGER NOT NULL,
  quantity_change INTEGER NOT NULL, -- Positive for increase, negative for decrease
  quantity_after INTEGER NOT NULL,

  -- Reference to related entities
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Transaction metadata
  reason VARCHAR(200),
  reason_ar VARCHAR(200),
  reason_fr VARCHAR(200),
  notes TEXT,

  -- Cost tracking
  unit_cost DECIMAL(10, 2),
  total_cost DECIMAL(10, 2),

  -- Timestamp
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Enable RLS
ALTER TABLE inventory_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Store admins can view inventory transactions"
ON inventory_transactions FOR SELECT
USING (
  tenant_id IN (
    SELECT tenant_id FROM store_admins WHERE user_id = auth.uid()
  )
);

CREATE POLICY "Store admins can create inventory transactions"
ON inventory_transactions FOR INSERT
TO authenticated
WITH CHECK (
  tenant_id IN (
    SELECT tenant_id FROM store_admins WHERE user_id = auth.uid()
  )
);

-- Indexes for performance
CREATE INDEX idx_inventory_transactions_tenant ON inventory_transactions(tenant_id);
CREATE INDEX idx_inventory_transactions_product ON inventory_transactions(product_id);
CREATE INDEX idx_inventory_transactions_variant ON inventory_transactions(variant_id);
CREATE INDEX idx_inventory_transactions_type ON inventory_transactions(transaction_type);
CREATE INDEX idx_inventory_transactions_order ON inventory_transactions(order_id);
CREATE INDEX idx_inventory_transactions_created_at ON inventory_transactions(created_at DESC);

-- Function to automatically log inventory changes on order creation
CREATE OR REPLACE FUNCTION log_order_inventory_transaction()
RETURNS TRIGGER AS $$
BEGIN
  -- Log inventory transaction for each order item
  INSERT INTO inventory_transactions (
    tenant_id,
    product_id,
    transaction_type,
    quantity_before,
    quantity_change,
    quantity_after,
    order_id,
    user_id,
    reason,
    created_at,
    created_by
  )
  SELECT
    p.tenant_id,
    NEW.product_id,
    'sale',
    p.stock_quantity,
    -NEW.quantity,
    p.stock_quantity - NEW.quantity,
    NEW.order_id,
    o.user_id,
    'Order sale',
    NOW(),
    o.user_id
  FROM products p
  JOIN orders o ON o.id = NEW.order_id
  WHERE p.id = NEW.product_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to log inventory on order item creation
CREATE TRIGGER trigger_log_order_inventory
  AFTER INSERT ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION log_order_inventory_transaction();
