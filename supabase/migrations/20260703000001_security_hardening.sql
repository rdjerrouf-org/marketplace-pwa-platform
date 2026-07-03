-- Security hardening based on Supabase advisors (pre-production)
--
-- Fixes:
--   1. active_products_with_category view bypassed tenant RLS (SECURITY DEFINER behavior)
--   2. platform_revenue_summary materialized view was readable by customers
--   3. ~20 functions had a mutable search_path (search_path hijacking risk)
--   4. promotion_usages INSERT policy allowed unrestricted inserts

-- ============================================================================
-- 1. Make the products view respect the querying user's RLS (tenant isolation)
-- ============================================================================
ALTER VIEW public.active_products_with_category SET (security_invoker = on);

-- ============================================================================
-- 2. Platform revenue is platform-owner data — remove it from the public API.
--    Materialized views can't have RLS, so revoke access from the API roles.
-- ============================================================================
REVOKE SELECT ON public.platform_revenue_summary FROM anon, authenticated;

-- ============================================================================
-- 3. Pin a non-mutable search_path on every (non-extension) public function.
--    auth.* / schema-qualified refs still resolve; unqualified refs use public.
-- ============================================================================
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      -- skip functions owned by extensions (e.g. anything installed into public)
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e'
      )
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, extensions', r.sig);
  END LOOP;
END $$;

-- ============================================================================
-- 4. Tighten promotion_usages INSERT — a usage row must belong to the acting
--    user. (Server-side SECURITY DEFINER paths bypass RLS and are unaffected.)
-- ============================================================================
DROP POLICY IF EXISTS "System can insert promotion usage" ON public.promotion_usages;
CREATE POLICY "Users insert own promotion usage" ON public.promotion_usages
FOR INSERT WITH CHECK ((SELECT auth.uid()) = user_id);
