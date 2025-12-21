-- Add performance indexes for frequently queried columns

-- Tenants
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);
CREATE INDEX IF NOT EXISTS idx_tenants_active ON tenants(is_active) WHERE is_active = true;

-- Products
CREATE INDEX IF NOT EXISTS idx_products_tenant_category ON products(tenant_id, category_id);
CREATE INDEX IF NOT EXISTS idx_products_tenant_active ON products(tenant_id, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_tenant_featured ON products(tenant_id, is_featured) WHERE is_featured = true;
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku) WHERE sku IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price);
CREATE INDEX IF NOT EXISTS idx_products_stock ON products(stock_quantity);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);

-- Categories
CREATE INDEX IF NOT EXISTS idx_categories_tenant ON categories(tenant_id);
CREATE INDEX IF NOT EXISTS idx_categories_tenant_active ON categories(tenant_id) WHERE categories.id IS NOT NULL;

-- Orders
CREATE INDEX IF NOT EXISTS idx_orders_tenant_status ON orders(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_tenant_user ON orders(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_total ON orders(total);

-- Order Items
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- Cart Items
CREATE INDEX IF NOT EXISTS idx_cart_items_user ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_tenant_user ON cart_items(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON cart_items(product_id);

-- Profiles
CREATE INDEX IF NOT EXISTS idx_profiles_tenant ON profiles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_profiles_user ON profiles(id);

-- Store Admins
CREATE INDEX IF NOT EXISTS idx_store_admins_user ON store_admins(user_id);
CREATE INDEX IF NOT EXISTS idx_store_admins_tenant ON store_admins(tenant_id);
CREATE INDEX IF NOT EXISTS idx_store_admins_tenant_user ON store_admins(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_store_admins_role ON store_admins(role);

-- Composite indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_products_search ON products(tenant_id, is_active, category_id) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_orders_management ON orders(tenant_id, status, created_at DESC);
