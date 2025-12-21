-- Migration: Add Chargily payment settings to tenants table
-- This enables each store owner to configure their own Chargily account

-- Add Chargily configuration columns to tenants table
ALTER TABLE tenants
  -- Encrypted API credentials (store owner's Chargily API key)
  ADD COLUMN chargily_api_secret_key_encrypted TEXT,

  -- Chargily settings
  ADD COLUMN chargily_mode TEXT DEFAULT 'test' CHECK (chargily_mode IN ('test', 'live')),
  ADD COLUMN chargily_enabled BOOLEAN DEFAULT false,

  -- Store owner verification info
  ADD COLUMN chargily_account_email TEXT,
  ADD COLUMN chargily_verified_at TIMESTAMPTZ,

  -- Feature flags
  ADD COLUMN online_payments_enabled BOOLEAN DEFAULT false,

  -- Audit timestamps
  ADD COLUMN chargily_configured_at TIMESTAMPTZ,
  ADD COLUMN chargily_last_test_at TIMESTAMPTZ;

-- Add comments for documentation
COMMENT ON COLUMN tenants.chargily_api_secret_key_encrypted IS
  'Encrypted Chargily API secret key. Each store owner manages their own Chargily account. Platform owner never touches customer payments.';

COMMENT ON COLUMN tenants.chargily_mode IS
  'Chargily environment mode: test (sandbox) or live (production). Store owner controls this setting.';

COMMENT ON COLUMN tenants.chargily_enabled IS
  'Whether this store has enabled Chargily payment integration. Must have valid API key and pass connection test.';

COMMENT ON COLUMN tenants.online_payments_enabled IS
  'Master switch for online payments. Even if Chargily is configured, store owner can disable online payments here.';

-- Add index for quick lookup of payment-enabled stores
CREATE INDEX idx_tenants_chargily_enabled ON tenants(chargily_enabled) WHERE chargily_enabled = true;
CREATE INDEX idx_tenants_payments_enabled ON tenants(online_payments_enabled) WHERE online_payments_enabled = true;
