-- Migration: Add Platform Financial Management
-- Created: 2024-12-22
-- Description: Platform revenue tracking, store subscriptions, invoices, and financial analytics

-- ============================================================================
-- Subscription Plans Table
-- ============================================================================

CREATE TABLE subscription_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  name_ar VARCHAR(100),
  name_fr VARCHAR(100),
  description TEXT,
  description_ar TEXT,
  description_fr TEXT,

  -- Pricing (in whole DZD)
  monthly_price INTEGER NOT NULL CHECK (monthly_price >= 0),
  yearly_price INTEGER CHECK (yearly_price >= 0),

  -- Features
  max_products INTEGER, -- NULL = unlimited
  max_orders_per_month INTEGER, -- NULL = unlimited
  max_storage_mb INTEGER, -- NULL = unlimited
  features JSONB DEFAULT '[]'::jsonb, -- Array of feature flags

  -- Status
  is_active BOOLEAN DEFAULT true,
  is_default BOOLEAN DEFAULT false,
  display_order INTEGER DEFAULT 0,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Store Subscriptions Table
-- ============================================================================

CREATE TABLE store_subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE RESTRICT,

  -- Subscription Period
  billing_cycle VARCHAR(20) NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  next_billing_date DATE NOT NULL,

  -- Pricing
  amount INTEGER NOT NULL CHECK (amount > 0), -- Amount in whole DZD
  currency VARCHAR(3) DEFAULT 'DZD',

  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trial', 'past_due', 'cancelled', 'expired')),
  trial_end_date DATE,

  -- Payment
  auto_renew BOOLEAN DEFAULT true,
  last_payment_date TIMESTAMPTZ,
  last_payment_amount INTEGER,

  -- Cancellation
  cancelled_at TIMESTAMPTZ,
  cancelled_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  cancellation_reason TEXT,

  -- Metadata
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Platform Invoices Table
-- ============================================================================

CREATE TABLE platform_invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number VARCHAR(50) NOT NULL UNIQUE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  subscription_id UUID REFERENCES store_subscriptions(id) ON DELETE SET NULL,

  -- Invoice Details
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,

  -- Amounts (in whole DZD)
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  tax_amount INTEGER DEFAULT 0 CHECK (tax_amount >= 0),
  discount_amount INTEGER DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  currency VARCHAR(3) DEFAULT 'DZD',

  -- Line Items
  items JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of {description, quantity, unit_price, total}

  -- Payment Status
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  paid_at TIMESTAMPTZ,
  paid_amount INTEGER CHECK (paid_amount >= 0),
  payment_method VARCHAR(50),
  payment_reference TEXT,

  -- Notes
  notes TEXT,
  internal_notes TEXT, -- Not visible to store owner

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Platform Transactions Table (Revenue Tracking)
-- ============================================================================

CREATE TABLE platform_transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES platform_invoices(id) ON DELETE SET NULL,
  subscription_id UUID REFERENCES store_subscriptions(id) ON DELETE SET NULL,

  -- Transaction Type
  transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN (
    'subscription_payment',
    'one_time_payment',
    'refund',
    'credit',
    'adjustment'
  )),

  -- Amount (in whole DZD)
  amount INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'DZD',

  -- Payment Details
  payment_method VARCHAR(50),
  payment_reference TEXT,
  payment_date TIMESTAMPTZ DEFAULT NOW(),

  -- Status
  status VARCHAR(20) NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),

  -- Metadata
  description TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Platform Revenue Summary (Materialized View for Performance)
-- ============================================================================

CREATE MATERIALIZED VIEW platform_revenue_summary AS
SELECT
  DATE_TRUNC('month', payment_date) AS month,
  COUNT(DISTINCT tenant_id) AS active_stores,
  COUNT(*) AS transaction_count,
  SUM(CASE WHEN transaction_type = 'subscription_payment' THEN amount ELSE 0 END) AS subscription_revenue,
  SUM(CASE WHEN transaction_type = 'one_time_payment' THEN amount ELSE 0 END) AS one_time_revenue,
  SUM(CASE WHEN transaction_type = 'refund' THEN ABS(amount) ELSE 0 END) AS refund_amount,
  SUM(amount) AS total_revenue
FROM platform_transactions
WHERE status = 'completed'
GROUP BY DATE_TRUNC('month', payment_date)
ORDER BY month DESC;

-- Index for fast refresh
CREATE UNIQUE INDEX idx_platform_revenue_summary_month ON platform_revenue_summary(month);

-- Function to refresh the materialized view
CREATE OR REPLACE FUNCTION refresh_revenue_summary()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY platform_revenue_summary;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Indexes
-- ============================================================================

-- Subscription Plans
CREATE INDEX idx_subscription_plans_active ON subscription_plans(is_active);
CREATE INDEX idx_subscription_plans_default ON subscription_plans(is_default) WHERE is_default = true;

-- Store Subscriptions
CREATE INDEX idx_store_subscriptions_tenant ON store_subscriptions(tenant_id);
CREATE INDEX idx_store_subscriptions_plan ON store_subscriptions(plan_id);
CREATE INDEX idx_store_subscriptions_status ON store_subscriptions(status);
CREATE INDEX idx_store_subscriptions_billing_date ON store_subscriptions(next_billing_date);
CREATE INDEX idx_store_subscriptions_active ON store_subscriptions(tenant_id, status) WHERE status = 'active';

-- Platform Invoices
CREATE INDEX idx_platform_invoices_tenant ON platform_invoices(tenant_id);
CREATE INDEX idx_platform_invoices_subscription ON platform_invoices(subscription_id);
CREATE INDEX idx_platform_invoices_status ON platform_invoices(status);
CREATE INDEX idx_platform_invoices_due_date ON platform_invoices(due_date);
CREATE INDEX idx_platform_invoices_number ON platform_invoices(invoice_number);

-- Platform Transactions
CREATE INDEX idx_platform_transactions_tenant ON platform_transactions(tenant_id);
CREATE INDEX idx_platform_transactions_invoice ON platform_transactions(invoice_id);
CREATE INDEX idx_platform_transactions_subscription ON platform_transactions(subscription_id);
CREATE INDEX idx_platform_transactions_type ON platform_transactions(transaction_type);
CREATE INDEX idx_platform_transactions_status ON platform_transactions(status);
CREATE INDEX idx_platform_transactions_date ON platform_transactions(payment_date DESC);

-- ============================================================================
-- Row Level Security (RLS) Policies
-- ============================================================================

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_transactions ENABLE ROW LEVEL SECURITY;

-- Subscription Plans Policies (read-only for authenticated users)
CREATE POLICY "Anyone can view active subscription plans"
  ON subscription_plans FOR SELECT
  USING (is_active = true);

-- Store Subscriptions Policies
CREATE POLICY "Store owners can view their subscriptions"
  ON store_subscriptions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = store_subscriptions.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
    )
  );

-- Platform Invoices Policies
CREATE POLICY "Store owners can view their invoices"
  ON platform_invoices FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = platform_invoices.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
    )
  );

-- Platform Transactions Policies (store owners can only view their own)
CREATE POLICY "Store owners can view their transactions"
  ON platform_transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM store_admins
      WHERE store_admins.tenant_id = platform_transactions.tenant_id
      AND store_admins.user_id = auth.uid()
      AND store_admins.is_active = true
    )
  );

-- ============================================================================
-- Triggers
-- ============================================================================

-- Update timestamp trigger for subscription_plans
CREATE TRIGGER update_subscription_plans_updated_at
  BEFORE UPDATE ON subscription_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update timestamp trigger for store_subscriptions
CREATE TRIGGER update_store_subscriptions_updated_at
  BEFORE UPDATE ON store_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update timestamp trigger for platform_invoices
CREATE TRIGGER update_platform_invoices_updated_at
  BEFORE UPDATE ON platform_invoices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Auto-generate invoice number
CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.invoice_number IS NULL THEN
    NEW.invoice_number := 'INV-' || TO_CHAR(NOW(), 'YYYYMM') || '-' || LPAD(nextval('invoice_number_seq')::TEXT, 6, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE SEQUENCE invoice_number_seq START 1;

CREATE TRIGGER generate_invoice_number_trigger
  BEFORE INSERT ON platform_invoices
  FOR EACH ROW
  EXECUTE FUNCTION generate_invoice_number();

-- Auto-create transaction when invoice is marked as paid
CREATE OR REPLACE FUNCTION create_transaction_on_payment()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create transaction when status changes to 'paid' and no previous transaction exists
  IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
    INSERT INTO platform_transactions (
      tenant_id,
      invoice_id,
      subscription_id,
      transaction_type,
      amount,
      currency,
      payment_method,
      payment_reference,
      payment_date,
      status,
      description
    ) VALUES (
      NEW.tenant_id,
      NEW.id,
      NEW.subscription_id,
      CASE
        WHEN NEW.subscription_id IS NOT NULL THEN 'subscription_payment'
        ELSE 'one_time_payment'
      END,
      NEW.paid_amount,
      NEW.currency,
      NEW.payment_method,
      NEW.payment_reference,
      NEW.paid_at,
      'completed',
      'Payment for invoice ' || NEW.invoice_number
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_transaction_on_payment_trigger
  AFTER UPDATE ON platform_invoices
  FOR EACH ROW
  EXECUTE FUNCTION create_transaction_on_payment();

-- ============================================================================
-- Seed Default Subscription Plans
-- ============================================================================

INSERT INTO subscription_plans (name, name_ar, name_fr, description, description_ar, description_fr, monthly_price, yearly_price, max_products, max_orders_per_month, features, is_default, display_order)
VALUES
  -- Starter Plan
  (
    'Starter',
    'المبتدئ',
    'Débutant',
    'Perfect for small grocery stores getting started',
    'مثالي للمتاجر الصغيرة التي تبدأ',
    'Parfait pour les petites épiceries qui démarrent',
    5000, -- 5,000 DZD/month
    50000, -- 50,000 DZD/year (2 months free)
    100, -- Max 100 products
    500, -- Max 500 orders/month
    '["basic_analytics", "email_support", "mobile_app"]'::jsonb,
    true, -- Default plan
    1
  ),

  -- Professional Plan
  (
    'Professional',
    'الاحترافي',
    'Professionnel',
    'For growing stores with more features',
    'للمتاجر المتنامية مع المزيد من الميزات',
    'Pour les magasins en croissance avec plus de fonctionnalités',
    10000, -- 10,000 DZD/month
    100000, -- 100,000 DZD/year
    500, -- Max 500 products
    2000, -- Max 2000 orders/month
    '["advanced_analytics", "priority_support", "mobile_app", "custom_branding", "multiple_admins"]'::jsonb,
    false,
    2
  ),

  -- Enterprise Plan
  (
    'Enterprise',
    'المؤسسة',
    'Entreprise',
    'Unlimited everything for large operations',
    'كل شيء غير محدود للعمليات الكبيرة',
    'Tout illimité pour les grandes opérations',
    20000, -- 20,000 DZD/month
    200000, -- 200,000 DZD/year
    NULL, -- Unlimited products
    NULL, -- Unlimited orders
    '["advanced_analytics", "priority_support", "mobile_app", "custom_branding", "multiple_admins", "api_access", "white_label", "dedicated_support"]'::jsonb,
    false,
    3
  );

-- ============================================================================
-- Create Default Subscriptions for Existing Tenants
-- ============================================================================

-- Assign all existing tenants to the default (Starter) plan
INSERT INTO store_subscriptions (tenant_id, plan_id, billing_cycle, start_date, end_date, next_billing_date, amount, status)
SELECT
  t.id as tenant_id,
  sp.id as plan_id,
  'monthly' as billing_cycle,
  CURRENT_DATE as start_date,
  CURRENT_DATE + INTERVAL '1 month' as end_date,
  CURRENT_DATE + INTERVAL '1 month' as next_billing_date,
  sp.monthly_price as amount,
  'trial' as status -- Start with trial status
FROM tenants t
CROSS JOIN subscription_plans sp
WHERE sp.is_default = true
AND NOT EXISTS (
  SELECT 1 FROM store_subscriptions ss
  WHERE ss.tenant_id = t.id
);

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE subscription_plans IS 'Subscription plans available for store owners';
COMMENT ON TABLE store_subscriptions IS 'Store subscriptions and billing information';
COMMENT ON TABLE platform_invoices IS 'Invoices issued to store owners for platform fees';
COMMENT ON TABLE platform_transactions IS 'All financial transactions between platform and stores';
COMMENT ON MATERIALIZED VIEW platform_revenue_summary IS 'Monthly revenue summary for analytics (refresh periodically)';

COMMENT ON COLUMN subscription_plans.features IS 'JSONB array of feature flags enabled for this plan';
COMMENT ON COLUMN store_subscriptions.status IS 'Subscription status: active, trial, past_due, cancelled, expired';
COMMENT ON COLUMN platform_invoices.items IS 'JSONB array of invoice line items';
COMMENT ON COLUMN platform_transactions.transaction_type IS 'Type of transaction: subscription_payment, one_time_payment, refund, credit, adjustment';
