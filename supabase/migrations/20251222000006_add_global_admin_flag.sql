-- Migration: Add Global Admin Flag to Profiles
-- Created: 2024-12-22
-- Description: Add is_global_admin flag to identify platform administrators

ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS is_global_admin BOOLEAN DEFAULT false;

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_profiles_global_admin ON profiles(is_global_admin) WHERE is_global_admin = true;

-- Comment
COMMENT ON COLUMN profiles.is_global_admin IS 'Flag indicating if user is a platform administrator with access to global admin features';

-- Mark the first user as global admin (for development)
-- In production, this would be done manually through database
UPDATE profiles
SET is_global_admin = true
WHERE id = (SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1);
