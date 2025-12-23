-- Create Promotions Table for Store Admin
-- Version: 1.0
-- Created: December 22, 2024
-- Purpose: Store discount codes, flash sales, and promotional campaigns

-- ============================================================================
-- CREATE PROMOTIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS promotions (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Tenant Association (Multi-Tenant Isolation)
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  -- Promotion Identification
  code VARCHAR(50) NOT NULL,  -- Discount code (e.g., "SUMMER20", "FLASH50")
  name TEXT NOT NULL,          -- Internal name for admin reference
  description TEXT,            -- Description of the promotion

  -- Promotion Type
  type VARCHAR(20) NOT NULL CHECK (type IN (
    'percentage',    -- Percentage discount (e.g., 20% off)
    'fixed',         -- Fixed amount discount (e.g., 500 DZD off)
    'buy_x_get_y',   -- Buy X items, get Y free/discounted
    'free_shipping'  -- Free delivery
  )),

  -- Discount Value
  discount_value INTEGER NOT NULL,  -- Percentage (20) or fixed amount in DZD (500)

  -- Minimum Requirements
  min_purchase_amount INTEGER DEFAULT 0,  -- Minimum order total to apply (DZD)
  min_quantity INTEGER DEFAULT 0,         -- Minimum quantity of items

  -- Usage Limits
  max_uses INTEGER,                       -- Maximum total uses (NULL = unlimited)
  max_uses_per_customer INTEGER DEFAULT 1, -- Max uses per customer
  current_uses INTEGER DEFAULT 0,         -- Current total usage count

  -- Product Restrictions (JSONB for flexibility)
  applicable_products JSONB DEFAULT '[]',     -- Array of product IDs ([] = all products)
  applicable_categories JSONB DEFAULT '[]',   -- Array of category IDs ([] = all categories)
  excluded_products JSONB DEFAULT '[]',       -- Array of excluded product IDs

  -- Buy X Get Y Settings (for buy_x_get_y type)
  buy_quantity INTEGER,                   -- Buy X items
  get_quantity INTEGER,                   -- Get Y items
  get_discount_percentage INTEGER,        -- Discount on Y items (0-100)

  -- Scheduling
  starts_at TIMESTAMPTZ NOT NULL,        -- Promotion start date/time
  ends_at TIMESTAMPTZ,                    -- Promotion end date/time (NULL = no end)

  -- Status
  is_active BOOLEAN DEFAULT true,         -- Whether promotion is enabled
  is_featured BOOLEAN DEFAULT false,      -- Featured on store homepage

  -- Audit Trail
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),  -- Admin who created it

  -- Constraints
  CONSTRAINT unique_promotion_code_per_tenant UNIQUE (tenant_id, code),
  CONSTRAINT valid_dates CHECK (ends_at IS NULL OR ends_at > starts_at),
  CONSTRAINT valid_discount_value CHECK (
    (type = 'percentage' AND discount_value > 0 AND discount_value <= 100) OR
    (type = 'fixed' AND discount_value > 0) OR
    (type = 'buy_x_get_y') OR
    (type = 'free_shipping')
  )
);

-- ============================================================================
-- CREATE PROMOTION USAGES TABLE (Track individual uses)
-- ============================================================================

CREATE TABLE IF NOT EXISTS promotion_usages (
  -- Primary Key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Associations
  promotion_id UUID NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  -- Usage Details
  discount_amount INTEGER NOT NULL,  -- Actual discount applied (DZD)
  original_amount INTEGER NOT NULL,  -- Order amount before discount (DZD)
  final_amount INTEGER NOT NULL,     -- Order amount after discount (DZD)

  -- Audit Trail
  used_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT unique_promotion_per_order UNIQUE (promotion_id, order_id)
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Promotions table indexes
CREATE INDEX idx_promotions_tenant_id ON promotions(tenant_id);
CREATE INDEX idx_promotions_code ON promotions(code);
CREATE INDEX idx_promotions_is_active ON promotions(is_active);
CREATE INDEX idx_promotions_starts_at ON promotions(starts_at);
CREATE INDEX idx_promotions_ends_at ON promotions(ends_at);
CREATE INDEX idx_promotions_tenant_active ON promotions(tenant_id, is_active);

-- Promotion usages table indexes
CREATE INDEX idx_promotion_usages_promotion_id ON promotion_usages(promotion_id);
CREATE INDEX idx_promotion_usages_order_id ON promotion_usages(order_id);
CREATE INDEX idx_promotion_usages_user_id ON promotion_usages(user_id);
CREATE INDEX idx_promotion_usages_tenant_id ON promotion_usages(tenant_id);

-- ============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

ALTER TABLE promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE promotion_usages ENABLE ROW LEVEL SECURITY;

-- Promotions: Public can view active promotions for a store
CREATE POLICY "Anyone can view active promotions"
  ON promotions FOR SELECT
  USING (is_active = true AND starts_at <= NOW() AND (ends_at IS NULL OR ends_at > NOW()));

-- Promotions: Store admins can manage their store's promotions
CREATE POLICY "Store admins can manage their promotions"
  ON promotions FOR ALL
  USING (
    tenant_id IN (
      SELECT tenant_id FROM store_admins
      WHERE user_id = auth.uid()
        AND is_active = true
        AND (permissions->>'products' = 'true' OR permissions->>'settings' = 'true')
    )
  )
  WITH CHECK (
    tenant_id IN (
      SELECT tenant_id FROM store_admins
      WHERE user_id = auth.uid()
        AND is_active = true
        AND (permissions->>'products' = 'true' OR permissions->>'settings' = 'true')
    )
  );

-- Promotion Usages: Users can view their own usage history
CREATE POLICY "Users can view their own promotion usage"
  ON promotion_usages FOR SELECT
  USING (user_id = auth.uid());

-- Promotion Usages: Store admins can view their store's promotion usage
CREATE POLICY "Store admins can view promotion usage"
  ON promotion_usages FOR SELECT
  USING (
    tenant_id IN (
      SELECT tenant_id FROM store_admins
      WHERE user_id = auth.uid()
        AND is_active = true
    )
  );

-- Promotion Usages: System can insert (during checkout)
CREATE POLICY "System can insert promotion usage"
  ON promotion_usages FOR INSERT
  WITH CHECK (true);  -- Will be validated by server action

-- ============================================================================
-- FUNCTIONS & TRIGGERS
-- ============================================================================

-- Function: Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_promotions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-update updated_at on promotions
CREATE TRIGGER trigger_update_promotions_updated_at
  BEFORE UPDATE ON promotions
  FOR EACH ROW
  EXECUTE FUNCTION update_promotions_updated_at();

-- Function: Increment promotion usage count
CREATE OR REPLACE FUNCTION increment_promotion_usage()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE promotions
  SET current_uses = current_uses + 1
  WHERE id = NEW.promotion_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger: Auto-increment current_uses when promotion is used
CREATE TRIGGER trigger_increment_promotion_usage
  AFTER INSERT ON promotion_usages
  FOR EACH ROW
  EXECUTE FUNCTION increment_promotion_usage();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE promotions IS 'Store promotional campaigns: discount codes, flash sales, and special offers';
COMMENT ON TABLE promotion_usages IS 'Tracks individual promotion usage for analytics and usage limits';

COMMENT ON COLUMN promotions.type IS 'Type: percentage, fixed, buy_x_get_y, free_shipping';
COMMENT ON COLUMN promotions.discount_value IS 'Percentage (20) or fixed DZD amount (500)';
COMMENT ON COLUMN promotions.applicable_products IS 'Array of product UUIDs (empty = all products)';
COMMENT ON COLUMN promotions.applicable_categories IS 'Array of category UUIDs (empty = all categories)';
COMMENT ON COLUMN promotions.max_uses IS 'NULL = unlimited total uses';
COMMENT ON COLUMN promotions.current_uses IS 'Auto-incremented by trigger on promotion_usages insert';
