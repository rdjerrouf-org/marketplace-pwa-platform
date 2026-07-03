-- Performance pass based on Supabase advisors
--
-- 1. Drop 3 duplicate indexes (identical column lists — verified)
-- 2. Wrap auth.* calls in RLS policies as init-plans: auth.uid() -> (select auth.uid())
--    This is SEMANTICALLY IDENTICAL (same value) but evaluated ONCE per query
--    instead of once per row — a big win on large scans. RLS behavior is unchanged.

-- ============================================================================
-- 1. Duplicate indexes (keep the tenant-scoped / clearer-named one)
-- ============================================================================
DROP INDEX IF EXISTS public.idx_orders_status;      -- dup of idx_orders_tenant_status (tenant_id, status)
DROP INDEX IF EXISTS public.idx_products_active;     -- dup of idx_products_tenant_active (tenant_id, is_active)
DROP INDEX IF EXISTS public.idx_profiles_email;      -- dup of idx_profiles_user (id) — misnamed, on id

-- ============================================================================
-- 2. Rewrite bare auth.* calls in policies to the init-plan form
-- ============================================================================
DO $$
DECLARE
  r record;
  new_qual text;
  new_check text;
  stmt text;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'public'
      AND (
        (qual       IS NOT NULL AND lower(qual)       ~ 'auth\.(uid|jwt|role)\(\)'
                                AND lower(qual)       !~ 'select auth\.(uid|jwt|role)\(\)')
        OR
        (with_check IS NOT NULL AND lower(with_check) ~ 'auth\.(uid|jwt|role)\(\)'
                                AND lower(with_check) !~ 'select auth\.(uid|jwt|role)\(\)')
      )
  LOOP
    new_qual  := r.qual;
    new_check := r.with_check;

    IF new_qual IS NOT NULL THEN
      new_qual := regexp_replace(new_qual, 'auth\.uid\(\)',  '(select auth.uid())',  'g');
      new_qual := regexp_replace(new_qual, 'auth\.jwt\(\)',  '(select auth.jwt())',  'g');
      new_qual := regexp_replace(new_qual, 'auth\.role\(\)', '(select auth.role())', 'g');
    END IF;

    IF new_check IS NOT NULL THEN
      new_check := regexp_replace(new_check, 'auth\.uid\(\)',  '(select auth.uid())',  'g');
      new_check := regexp_replace(new_check, 'auth\.jwt\(\)',  '(select auth.jwt())',  'g');
      new_check := regexp_replace(new_check, 'auth\.role\(\)', '(select auth.role())', 'g');
    END IF;

    stmt := format('ALTER POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
    IF new_qual  IS NOT NULL THEN stmt := stmt || format(' USING (%s)',      new_qual);  END IF;
    IF new_check IS NOT NULL THEN stmt := stmt || format(' WITH CHECK (%s)', new_check); END IF;

    RAISE NOTICE 'Rewriting policy % on %.%', r.policyname, r.schemaname, r.tablename;
    EXECUTE stmt;
  END LOOP;
END $$;
