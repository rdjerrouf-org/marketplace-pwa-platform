-- Create delivery_zones table for zone-based delivery pricing
CREATE TABLE IF NOT EXISTS delivery_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  -- Zone identification
  zone_name VARCHAR(100) NOT NULL,
  zone_name_ar VARCHAR(100),
  zone_name_fr VARCHAR(100),

  -- Geographic coverage
  wilaya_codes TEXT[], -- Array of wilaya codes covered
  commune_codes TEXT[], -- Array of commune codes covered
  postal_codes TEXT[], -- Array of postal codes covered

  -- Delivery settings
  delivery_fee DECIMAL(10, 2) NOT NULL DEFAULT 0,
  free_delivery_threshold DECIMAL(10, 2), -- Order amount for free delivery
  min_order_amount DECIMAL(10, 2), -- Minimum order for this zone
  max_order_amount DECIMAL(10, 2), -- Maximum order for this zone

  -- Delivery timing
  estimated_delivery_days INTEGER DEFAULT 1,
  delivery_days JSONB, -- {"monday": true, "tuesday": true, ...}
  delivery_time_slots JSONB, -- [{"start": "09:00", "end": "12:00"}, ...]

  -- Zone status
  is_active BOOLEAN DEFAULT TRUE,
  priority INTEGER DEFAULT 0, -- For overlapping zones

  -- Metadata
  description TEXT,
  description_ar TEXT,
  description_fr TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Anyone can view active delivery zones"
ON delivery_zones FOR SELECT
USING (is_active = true);

CREATE POLICY "Tenant isolation for delivery zones"
ON delivery_zones FOR ALL
USING (
  tenant_id IN (
    SELECT id FROM tenants WHERE id = delivery_zones.tenant_id
  )
);

-- Indexes for performance
CREATE INDEX idx_delivery_zones_tenant ON delivery_zones(tenant_id);
CREATE INDEX idx_delivery_zones_active ON delivery_zones(is_active) WHERE is_active = true;
CREATE INDEX idx_delivery_zones_priority ON delivery_zones(priority);
CREATE INDEX idx_delivery_zones_wilaya ON delivery_zones USING GIN(wilaya_codes);
CREATE INDEX idx_delivery_zones_commune ON delivery_zones USING GIN(commune_codes);
CREATE INDEX idx_delivery_zones_postal ON delivery_zones USING GIN(postal_codes);

-- Trigger for updated_at
CREATE TRIGGER update_delivery_zones_updated_at
  BEFORE UPDATE ON delivery_zones
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add delivery_zone_id to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone_id UUID REFERENCES delivery_zones(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_orders_delivery_zone ON orders(delivery_zone_id);
