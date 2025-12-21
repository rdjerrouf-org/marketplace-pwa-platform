-- Create product_variants table for product variations (size, weight, packaging)
CREATE TABLE IF NOT EXISTS product_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,

  -- Variant identification
  sku VARCHAR(100) UNIQUE,
  barcode VARCHAR(100),

  -- Variant attributes
  variant_name VARCHAR(200), -- e.g., "500g", "1L", "Pack of 6"
  variant_name_ar VARCHAR(200),
  variant_name_fr VARCHAR(200),

  -- Variant options (JSONB for flexibility)
  options JSONB, -- {"size": "500g", "packaging": "bottle", "color": "red"}

  -- Pricing
  price DECIMAL(10, 2) NOT NULL,
  sale_price DECIMAL(10, 2),
  cost_price DECIMAL(10, 2),

  -- Inventory
  stock_quantity INTEGER DEFAULT 0,
  weight DECIMAL(10, 2),
  volume DECIMAL(10, 2),

  -- Images
  image_url TEXT,
  images JSONB,

  -- Status
  is_active BOOLEAN DEFAULT TRUE,
  is_default BOOLEAN DEFAULT FALSE, -- Default variant for the product

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view active product variants"
ON product_variants FOR SELECT
USING (is_active = true);

CREATE POLICY "Tenant isolation for product variants"
ON product_variants FOR ALL
USING (
  tenant_id IN (
    SELECT id FROM tenants WHERE id = product_variants.tenant_id
  )
);

-- Indexes for performance
CREATE INDEX idx_product_variants_tenant ON product_variants(tenant_id);
CREATE INDEX idx_product_variants_product ON product_variants(product_id);
CREATE INDEX idx_product_variants_sku ON product_variants(sku);
CREATE INDEX idx_product_variants_barcode ON product_variants(barcode);
CREATE INDEX idx_product_variants_active ON product_variants(is_active) WHERE is_active = true;
CREATE INDEX idx_product_variants_default ON product_variants(is_default) WHERE is_default = true;

-- Trigger for updated_at
CREATE TRIGGER update_product_variants_updated_at
  BEFORE UPDATE ON product_variants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add variant_id to cart_items and order_items
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS variant_name VARCHAR(200);

CREATE INDEX IF NOT EXISTS idx_cart_items_variant ON cart_items(variant_id);
CREATE INDEX IF NOT EXISTS idx_order_items_variant ON order_items(variant_id);

-- Constraint: Only one default variant per product
CREATE UNIQUE INDEX idx_product_variants_one_default
ON product_variants(product_id)
WHERE is_default = true;
