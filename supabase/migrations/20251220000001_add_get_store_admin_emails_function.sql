-- Function to get store admin emails from auth.users
-- This is needed because Supabase client cannot join auth.users table directly
-- Solves the issue where profiles table doesn't have email column

CREATE OR REPLACE FUNCTION get_store_admin_emails(tenant_uuid UUID)
RETURNS TABLE(user_id UUID, email VARCHAR(255), role VARCHAR(20))
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with elevated privileges to access auth.users
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sa.user_id,
    au.email,
    sa.role
  FROM store_admins sa
  INNER JOIN auth.users au ON sa.user_id = au.id
  WHERE sa.tenant_id = tenant_uuid
    AND sa.is_active = true
  ORDER BY sa.created_at ASC;
END;
$$;

-- Grant execute permission to authenticated users and service role
GRANT EXECUTE ON FUNCTION get_store_admin_emails(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_store_admin_emails(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION get_store_admin_emails(UUID) TO anon;

-- Add comment for documentation
COMMENT ON FUNCTION get_store_admin_emails(UUID) IS
'Returns list of active store admin emails for a given tenant. Uses SECURITY DEFINER to access auth.users table which is normally restricted. This solves the issue where the profiles table does not have an email column - email is stored only in auth.users.';
