-- Migration: Add Product Images Table
-- Created: 2024-12-22
-- Description: Support multiple images per product with ordering and primary image selection

-- ============================================================================
-- Product Images Table
-- ============================================================================

CREATE TABLE product_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  display_order INTEGER DEFAULT 0,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX idx_product_images_product ON product_images(product_id);
CREATE INDEX idx_product_images_tenant ON product_images(tenant_id);
CREATE INDEX idx_product_images_primary ON product_images(product_id, is_primary);
CREATE INDEX idx_product_images_order ON product_images(product_id, display_order);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

-- Public can view product images
CREATE POLICY "Anyone can view product images"
  ON product_images FOR SELECT
  USING (true);

-- Store admins can manage product images
CREATE POLICY "Store admins can insert product images"
  ON product_images FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = product_images.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'products' = 'true'
    )
  );

CREATE POLICY "Store admins can update product images"
  ON product_images FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = product_images.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'products' = 'true'
    )
  );

CREATE POLICY "Store admins can delete product images"
  ON product_images FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = product_images.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND store_admins.permissions->>'products' = 'true'
    )
  );

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update timestamp trigger
CREATE TRIGGER update_product_images_updated_at
  BEFORE UPDATE ON product_images
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to ensure only one primary image per product
CREATE OR REPLACE FUNCTION ensure_single_primary_image()
RETURNS TRIGGER AS $$
BEGIN
  -- If setting this image as primary
  IF NEW.is_primary = true THEN
    -- Set all other images for this product to not primary
    UPDATE product_images
    SET is_primary = false
    WHERE product_id = NEW.product_id
    AND id != NEW.id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_ensure_single_primary_image
  BEFORE INSERT OR UPDATE ON product_images
  FOR EACH ROW
  WHEN (NEW.is_primary = true)
  EXECUTE FUNCTION ensure_single_primary_image();

-- Function to set first image as primary if no primary exists
CREATE OR REPLACE FUNCTION set_first_image_as_primary()
RETURNS TRIGGER AS $$
BEGIN
  -- If this is the first image for the product, make it primary
  IF NOT EXISTS (
    SELECT 1 FROM product_images
    WHERE product_id = NEW.product_id
    AND id != NEW.id
  ) THEN
    NEW.is_primary = true;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_first_image_as_primary
  BEFORE INSERT ON product_images
  FOR EACH ROW
  EXECUTE FUNCTION set_first_image_as_primary();

-- ============================================================================
-- Migrate Existing Product Images
-- ============================================================================

-- Copy existing product images to product_images table
INSERT INTO product_images (product_id, tenant_id, image_url, is_primary, display_order)
SELECT
  id as product_id,
  tenant_id,
  image_url,
  true as is_primary,
  0 as display_order
FROM products
WHERE image_url IS NOT NULL AND image_url != '';

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE product_images IS 'Multiple images for products with ordering and primary selection';
COMMENT ON COLUMN product_images.display_order IS 'Order in which images should be displayed (0 = first)';
COMMENT ON COLUMN product_images.is_primary IS 'Whether this is the primary/featured image for the product';
COMMENT ON COLUMN product_images.alt_text IS 'Alternative text for accessibility';
