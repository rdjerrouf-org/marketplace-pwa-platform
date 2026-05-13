-- Migration: Fix Critical RLS Tenant Isolation Vulnerabilities
-- Date: 2026-05-12
--
-- ISSUE: Multiple tables had write policies that checked only `auth.uid() IS NOT NULL`,
-- meaning ANY authenticated user could insert/update/delete records belonging to ANY tenant.
-- The most severe case: store_admins allowed anyone to elevate themselves to owner of any store.
--
-- This migration replaces broken policies with proper tenant-scoped checks.

-- ============================================================================
-- 1. store_admins (most critical — self-elevation to admin of any store was possible)
-- ============================================================================

DROP POLICY IF EXISTS "store_admins_authenticated_full" ON store_admins;

-- Users can view their own admin record (needed by middleware and server actions)
CREATE POLICY "store_admins_view_own" ON store_admins
FOR SELECT USING (user_id = (SELECT auth.uid()));

-- Active owners can view all admin records within their own tenant
CREATE POLICY "store_admins_owner_view_tenant" ON store_admins
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = store_admins.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.role = 'owner'
      AND sa.is_active = true
  )
);

-- Only active owners can add new admins to their tenant (platform uses service_role for initial owner)
CREATE POLICY "store_admins_owner_insert" ON store_admins
FOR INSERT WITH CHECK (
  tenant_id IN (
    SELECT sa.tenant_id FROM store_admins sa
    WHERE sa.user_id = (SELECT auth.uid())
      AND sa.role = 'owner'
      AND sa.is_active = true
  )
);

-- Owners can update admin records within their tenant
CREATE POLICY "store_admins_owner_update" ON store_admins
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = store_admins.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.role = 'owner'
      AND sa.is_active = true
  )
);

-- Owners can remove other admins from their tenant (but not themselves)
CREATE POLICY "store_admins_owner_delete" ON store_admins
FOR DELETE USING (
  user_id != (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = store_admins.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.role = 'owner'
      AND sa.is_active = true
  )
);

-- Service role bypass for platform admin operations (tenant creation, etc.)
CREATE POLICY "store_admins_service_role" ON store_admins
FOR ALL USING ((SELECT auth.jwt() ->> 'role') = 'service_role');

-- ============================================================================
-- 2. tenants (any auth'd user could update any store's name, settings, payment keys)
-- ============================================================================

DROP POLICY IF EXISTS "tenants_authenticated_write" ON tenants;

-- Only active owners can update their own tenant record
CREATE POLICY "tenants_owner_update" ON tenants
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = tenants.id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.role = 'owner'
      AND sa.is_active = true
  )
);

-- INSERT and DELETE are platform-only operations (done via service_role in admin.ts)
CREATE POLICY "tenants_service_role_write" ON tenants
FOR ALL USING ((SELECT auth.jwt() ->> 'role') = 'service_role');

-- ============================================================================
-- 3. categories (any auth'd user could mutate any tenant's categories)
-- ============================================================================

DROP POLICY IF EXISTS "categories_authenticated_write" ON categories;

-- Store admins (any active role) can manage their tenant's categories
CREATE POLICY "categories_store_admin_write" ON categories
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = categories.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = categories.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
);

-- ============================================================================
-- 4. products (any auth'd user could mutate any tenant's products)
-- ============================================================================

DROP POLICY IF EXISTS "products_authenticated_write" ON products;

-- Store admins (any active role) can manage their tenant's products
CREATE POLICY "products_store_admin_write" ON products
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = products.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = products.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
);

-- ============================================================================
-- 5. delivery_zones (tautological policy — effectively no restriction)
-- The old policy: tenant_id IN (SELECT id FROM tenants WHERE id = delivery_zones.tenant_id)
-- That's always true for any row that has a valid tenant_id FK.
-- ============================================================================

DROP POLICY IF EXISTS "Tenant isolation for delivery zones" ON delivery_zones;

-- Store admins can manage their tenant's delivery zones
CREATE POLICY "delivery_zones_store_admin_write" ON delivery_zones
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = delivery_zones.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = delivery_zones.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
);

-- ============================================================================
-- 6. product_variants (same tautological policy as delivery_zones)
-- ============================================================================

DROP POLICY IF EXISTS "Tenant isolation for product variants" ON product_variants;

-- Store admins can manage their tenant's product variants
CREATE POLICY "product_variants_store_admin_write" ON product_variants
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = product_variants.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM store_admins sa
    WHERE sa.tenant_id = product_variants.tenant_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
);

-- ============================================================================
-- 7. order_items (existing check verified order existence but not ownership)
-- ============================================================================

DROP POLICY IF EXISTS "order_items_authenticated_full" ON order_items;

-- Customers can access items only from their own orders
CREATE POLICY "order_items_own_orders" ON order_items
FOR ALL USING (
  EXISTS (
    SELECT 1 FROM orders
    WHERE orders.id = order_items.order_id
      AND orders.user_id = (SELECT auth.uid())
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM orders
    WHERE orders.id = order_items.order_id
      AND orders.user_id = (SELECT auth.uid())
  )
);

-- Store admins can view order items for their tenant's orders
CREATE POLICY "order_items_store_admin_view" ON order_items
FOR SELECT USING (
  EXISTS (
    SELECT 1 FROM orders o
    JOIN store_admins sa ON sa.tenant_id = o.tenant_id
    WHERE o.id = order_items.order_id
      AND sa.user_id = (SELECT auth.uid())
      AND sa.is_active = true
  )
);

-- ============================================================================
-- Verification queries (commented out — run manually to confirm)
-- ============================================================================
-- SELECT tablename, policyname, cmd, qual
-- FROM pg_policies
-- WHERE tablename IN (
--   'store_admins', 'tenants', 'categories', 'products',
--   'delivery_zones', 'product_variants', 'order_items'
-- )
-- ORDER BY tablename, cmd;
