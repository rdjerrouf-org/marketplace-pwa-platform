-- Migration: Convert currency amounts from NUMERIC to INTEGER
-- Algerian Dinar does not use decimals (centimes) in practice due to low currency value
-- This migration converts all monetary amounts to whole integers

-- Drop the view that depends on products.price
DROP VIEW IF EXISTS active_products_with_category;

-- Update orders table: Convert amounts to integers
ALTER TABLE orders
  -- Convert total from numeric(10,2) to integer
  ALTER COLUMN total TYPE INTEGER USING ROUND(total)::INTEGER,

  -- Convert subtotal from numeric(10,2) to integer
  ALTER COLUMN subtotal TYPE INTEGER USING ROUND(subtotal)::INTEGER,

  -- Convert delivery_fee from numeric(10,2) to integer
  ALTER COLUMN delivery_fee TYPE INTEGER USING ROUND(delivery_fee)::INTEGER;

-- Update tenants table: Convert amounts to integers
ALTER TABLE tenants
  -- Convert delivery_fee from numeric(10,2) to integer
  ALTER COLUMN delivery_fee TYPE INTEGER USING ROUND(delivery_fee)::INTEGER,

  -- Convert minimum_order from numeric(10,2) to integer
  ALTER COLUMN minimum_order TYPE INTEGER USING ROUND(minimum_order)::INTEGER;

-- Update products table: Convert amounts to integers
ALTER TABLE products
  -- Convert price from numeric(10,2) to integer
  ALTER COLUMN price TYPE INTEGER USING ROUND(price)::INTEGER,

  -- Convert sale_price from numeric(10,2) to integer (if exists)
  ALTER COLUMN sale_price TYPE INTEGER USING ROUND(sale_price)::INTEGER,

  -- Convert cost_price from numeric(10,2) to integer (if exists)
  ALTER COLUMN cost_price TYPE INTEGER USING ROUND(cost_price)::INTEGER;

-- Update product_variants table: Convert amounts to integers
ALTER TABLE product_variants
  -- Convert price from numeric(10,2) to integer
  ALTER COLUMN price TYPE INTEGER USING ROUND(price)::INTEGER;

-- Update order_items table: Convert amounts to integers
ALTER TABLE order_items
  -- Convert unit_price from numeric(10,2) to integer
  ALTER COLUMN unit_price TYPE INTEGER USING ROUND(unit_price)::INTEGER,

  -- Convert total_price from numeric(10,2) to integer
  ALTER COLUMN total_price TYPE INTEGER USING ROUND(total_price)::INTEGER;

-- Update delivery_zones table: Convert amounts to integers
ALTER TABLE delivery_zones
  -- Convert delivery_fee from numeric(10,2) to integer
  ALTER COLUMN delivery_fee TYPE INTEGER USING ROUND(delivery_fee)::INTEGER,

  -- Convert free_delivery_threshold from numeric(10,2) to integer
  ALTER COLUMN free_delivery_threshold TYPE INTEGER USING ROUND(free_delivery_threshold)::INTEGER,

  -- Convert min_order_amount from numeric(10,2) to integer
  ALTER COLUMN min_order_amount TYPE INTEGER USING ROUND(min_order_amount)::INTEGER,

  -- Convert max_order_amount from numeric(10,2) to integer
  ALTER COLUMN max_order_amount TYPE INTEGER USING ROUND(max_order_amount)::INTEGER;

-- Add comments explaining the change
COMMENT ON COLUMN orders.total IS
  'Total order amount in whole DZD (no decimals). Example: 1500 = 1,500 DZD';

COMMENT ON COLUMN orders.subtotal IS
  'Subtotal before delivery fees in whole DZD (no decimals)';

COMMENT ON COLUMN orders.delivery_fee IS
  'Delivery fee in whole DZD (no decimals)';

COMMENT ON COLUMN tenants.delivery_fee IS
  'Default delivery fee for this store in whole DZD (no decimals). Example: 200 = 200 DZD';

COMMENT ON COLUMN tenants.minimum_order IS
  'Minimum order amount required in whole DZD (no decimals). Example: 1000 = 1,000 DZD';

COMMENT ON COLUMN products.price IS
  'Product price in whole DZD (no decimals). Example: 250 = 250 DZD';

COMMENT ON COLUMN products.sale_price IS
  'Sale/discounted price in whole DZD (no decimals). NULL if no discount.';

-- Update default values to be integers
ALTER TABLE tenants
  ALTER COLUMN delivery_fee SET DEFAULT 200,
  ALTER COLUMN minimum_order SET DEFAULT 1000;

-- Recreate the view with INTEGER columns
CREATE VIEW active_products_with_category AS
SELECT
    p.*,
    c.name as category_name,
    c.name_ar as category_name_ar,
    c.name_fr as category_name_fr
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
WHERE p.is_active = true AND (c.is_active = true OR c.id IS NULL);

-- Grant permissions
GRANT SELECT ON active_products_with_category TO anon, authenticated;

-- Note: Existing data has been rounded to nearest whole number
-- For example: 1500.50 DZD becomes 1501 DZD, 1500.49 DZD becomes 1500 DZD
-- This is acceptable since decimals are not used in Algerian commerce
