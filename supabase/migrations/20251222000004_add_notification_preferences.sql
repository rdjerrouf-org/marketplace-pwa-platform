-- Migration: Add Notification Preferences
-- Created: 2024-12-22
-- Description: Store notification preferences for email and SMS alerts

-- ============================================================================
-- Notification Preferences Table
-- ============================================================================

CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE UNIQUE,

  -- Email Notifications
  email_enabled BOOLEAN DEFAULT true,
  email_address TEXT,

  -- Order Notifications
  notify_new_order BOOLEAN DEFAULT true,
  notify_order_status_change BOOLEAN DEFAULT true,
  notify_order_cancellation BOOLEAN DEFAULT true,
  notify_payment_received BOOLEAN DEFAULT true,

  -- Inventory Notifications
  notify_low_stock BOOLEAN DEFAULT true,
  low_stock_threshold INTEGER DEFAULT 10,
  notify_out_of_stock BOOLEAN DEFAULT true,

  -- Customer Notifications
  notify_new_customer BOOLEAN DEFAULT false,
  notify_customer_review BOOLEAN DEFAULT true,

  -- Financial Notifications
  notify_daily_sales_summary BOOLEAN DEFAULT false,
  notify_weekly_sales_summary BOOLEAN DEFAULT true,
  notify_monthly_sales_summary BOOLEAN DEFAULT true,
  daily_summary_time TIME DEFAULT '18:00:00',

  -- SMS Notifications (Algeria)
  sms_enabled BOOLEAN DEFAULT false,
  sms_phone TEXT,
  sms_provider VARCHAR(50), -- 'mobilis', 'djezzy', 'ooredoo'

  -- SMS Order Notifications
  sms_notify_new_order BOOLEAN DEFAULT false,
  sms_notify_urgent_orders BOOLEAN DEFAULT false,

  -- General Settings
  notification_language VARCHAR(5) DEFAULT 'ar', -- 'ar', 'fr', 'en'
  timezone VARCHAR(50) DEFAULT 'Africa/Algiers',

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Notification Log Table (for tracking sent notifications)
-- ============================================================================

CREATE TABLE notification_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  notification_type VARCHAR(50) NOT NULL,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('email', 'sms', 'push')),
  recipient TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'bounced')),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX idx_notification_preferences_tenant ON notification_preferences(tenant_id);
CREATE INDEX idx_notification_logs_tenant ON notification_logs(tenant_id);
CREATE INDEX idx_notification_logs_type ON notification_logs(notification_type);
CREATE INDEX idx_notification_logs_status ON notification_logs(status);
CREATE INDEX idx_notification_logs_created ON notification_logs(created_at DESC);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

ALTER TABLE notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

-- Notification Preferences Policies
CREATE POLICY "Store admins can view notification preferences"
  ON notification_preferences FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = notification_preferences.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
    )
  );

CREATE POLICY "Store admins can update notification preferences"
  ON notification_preferences FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = notification_preferences.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND (
        store_admins.permissions->>'settings' = 'true'
        OR store_admins.role = 'owner'
      )
    )
  );

CREATE POLICY "Store admins can insert notification preferences"
  ON notification_preferences FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = notification_preferences.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
      AND (
        store_admins.permissions->>'settings' = 'true'
        OR store_admins.role = 'owner'
      )
    )
  );

-- Notification Logs Policies (read-only for store admins)
CREATE POLICY "Store admins can view notification logs"
  ON notification_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = notification_logs.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
    )
  );

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update timestamp trigger for notification_preferences
CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Create Default Notification Preferences for Existing Tenants
-- ============================================================================

INSERT INTO notification_preferences (tenant_id)
SELECT id as tenant_id
FROM tenants
WHERE NOT EXISTS (
  SELECT 1 FROM notification_preferences
  WHERE notification_preferences.tenant_id = tenants.id
);

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE notification_preferences IS 'Store notification preferences for email and SMS alerts';
COMMENT ON TABLE notification_logs IS 'Log of all notifications sent to store owners';
COMMENT ON COLUMN notification_preferences.low_stock_threshold IS 'Trigger low stock alert when quantity falls below this value';
COMMENT ON COLUMN notification_preferences.daily_summary_time IS 'Time of day to send daily summary (in store timezone)';
COMMENT ON COLUMN notification_preferences.sms_provider IS 'Algerian mobile operator (Mobilis, Djezzy, Ooredoo)';
