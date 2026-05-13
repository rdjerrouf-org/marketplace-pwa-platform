-- Fix infinite recursion in store_admins RLS policies.
-- Root cause: policies on store_admins referenced the same table in subqueries,
-- and categories/products used ALL policies (which include SELECT), so any read
-- would trigger the recursive check.
-- Solution: SECURITY DEFINER function breaks recursion; split ALL into DML-only policies.

CREATE OR REPLACE FUNCTION public.check_store_admin_role(p_tenant_id uuid, p_role text DEFAULT NULL)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.store_admins
    WHERE tenant_id = p_tenant_id
      AND user_id = auth.uid()
      AND is_active = true
      AND (p_role IS NULL OR role = p_role)
  );
$$;

-- Categories: replace ALL policy with explicit INSERT/UPDATE/DELETE policies
DROP POLICY IF EXISTS categories_store_admin_write ON public.categories;

CREATE POLICY categories_store_admin_write ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK (public.check_store_admin_role(tenant_id));

CREATE POLICY categories_store_admin_update ON public.categories
  FOR UPDATE TO authenticated
  USING (public.check_store_admin_role(tenant_id));

CREATE POLICY categories_store_admin_delete ON public.categories
  FOR DELETE TO authenticated
  USING (public.check_store_admin_role(tenant_id));

-- Products: replace ALL policy with explicit INSERT/UPDATE/DELETE policies
DROP POLICY IF EXISTS products_store_admin_write ON public.products;

CREATE POLICY products_store_admin_write ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (public.check_store_admin_role(tenant_id));

CREATE POLICY products_store_admin_update ON public.products
  FOR UPDATE TO authenticated
  USING (public.check_store_admin_role(tenant_id));

CREATE POLICY products_store_admin_delete ON public.products
  FOR DELETE TO authenticated
  USING (public.check_store_admin_role(tenant_id));

-- store_admins: replace self-referential subqueries with the SECURITY DEFINER function
DROP POLICY IF EXISTS store_admins_owner_delete ON public.store_admins;
DROP POLICY IF EXISTS store_admins_owner_insert ON public.store_admins;
DROP POLICY IF EXISTS store_admins_owner_update ON public.store_admins;
DROP POLICY IF EXISTS store_admins_owner_view_tenant ON public.store_admins;

CREATE POLICY store_admins_owner_view_tenant ON public.store_admins
  FOR SELECT TO authenticated
  USING (public.check_store_admin_role(tenant_id));

CREATE POLICY store_admins_owner_insert ON public.store_admins
  FOR INSERT TO authenticated
  WITH CHECK (public.check_store_admin_role(tenant_id, 'owner'));

CREATE POLICY store_admins_owner_update ON public.store_admins
  FOR UPDATE TO authenticated
  USING (public.check_store_admin_role(tenant_id, 'owner'));

CREATE POLICY store_admins_owner_delete ON public.store_admins
  FOR DELETE TO authenticated
  USING (
    user_id <> auth.uid()
    AND public.check_store_admin_role(tenant_id, 'owner')
  );
