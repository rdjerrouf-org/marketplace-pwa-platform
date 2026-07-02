# Database Changes Required for Chargily Integration

## Current Status ✅

Your database is **mostly ready** but needs some additions for Chargily payment integration.

### Already Exists
- ✅ `orders.payment_status` column
- ✅ `orders.user_id` column
- ✅ `tenants` table with proper structure
- ✅ Complete RLS policies
- ✅ All base tables (products, cart, profiles, etc.)

---

## Changes Needed ❌

### 0. **Currency Amounts** - Convert to Integers (NEW!)
**File**: `supabase/migrations/20251218_convert_amounts_to_integers.sql`

**What it changes:**
- Converts ALL monetary amounts from `NUMERIC(10,2)` to `INTEGER`
- Affects: products, orders, tenants, order_items, delivery_zones, product_variants

**Why needed:** Algerian Dinar doesn't use decimals (centimes) in practice due to low currency value. Stores price in whole Dinars only (e.g., 1500 DZD, not 1500.50 DZD).

**Impact:**
- ✅ Simpler calculations (no floating-point errors)
- ✅ Faster database operations
- ✅ Direct Chargily integration (DZD uses whole numbers)
- ✅ Matches real-world pricing in Algeria

See: [docs/CURRENCY_INTEGERS_MIGRATION.md](CURRENCY_INTEGERS_MIGRATION.md) for details.

---

### 1. **Tenants Table** - Add Chargily Settings
**File**: `supabase/migrations/20251218_add_chargily_settings.sql`

**What it adds:**
```sql
ALTER TABLE tenants ADD COLUMN
  - chargily_api_secret_key_encrypted  -- Store owner's encrypted API key
  - chargily_mode                       -- 'test' or 'live'
  - chargily_enabled                    -- Boolean flag
  - chargily_account_email              -- For verification
  - online_payments_enabled             -- Master switch
  - chargily_configured_at              -- Timestamp
  - chargily_last_test_at               -- Last connection test
```

**Why needed:** Each store owner needs to store their own Chargily API credentials.

---

### 2. **Payment Transactions Table** - Track All Payments
**File**: `supabase/migrations/20251218_create_payment_transactions.sql`

**What it creates:**
```sql
CREATE TABLE payment_transactions (
  - checkout_id (Chargily session ID)
  - amount (INTEGER - whole DZD, no decimals)
  - status (pending/paid/failed/expired)
  - payment_method (edahabia/cib)
  - webhook_payload (for audit)
  - Multiple timestamps
)
```

**Why needed:** Audit trail for all payment attempts, webhook reconciliation, refund tracking.

**Special features:**
- ✅ Amount stored as INTEGER (matches Chargily DZD format)
- ✅ RLS policies for store admins and users
- ✅ Webhook payload storage for debugging

---

### 3. **Orders Table** - Link to Payments
**File**: `supabase/migrations/20251218_update_orders_for_payments.sql`

**What it adds:**
```sql
ALTER TABLE orders ADD COLUMN
  - payment_transaction_id  -- FK to payment_transactions
  - wilaya                  -- Algeria province
  - commune                 -- Algeria city
  - payment_method          -- 'cash' or 'card'
```

**Why needed:**
- Link orders to payment sessions
- Store Algeria-specific address for delivery
- Track payment method chosen

---

## How to Apply These Changes

### Option 1: Apply Migrations Individually (Recommended)

```bash
# Apply each migration in order
supabase db reset

# Or apply specific migrations
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -f /path/to/migration.sql
```

### Option 2: Apply All at Once

```bash
# Supabase will auto-detect new migration files
supabase db reset
```

---

## Migration Details

### Migration 1: Chargily Settings
- **Impact**: Zero data loss, only adds columns
- **Downtime**: None (backwards compatible)
- **Existing data**: Unchanged
- **New stores**: Can configure Chargily immediately

### Migration 2: Payment Transactions
- **Impact**: Creates new table (no existing data affected)
- **Downtime**: None
- **Dependencies**: Needs `orders` and `tenants` tables (already exist)

### Migration 3: Orders Update
- **Impact**: Adds 4 new columns to orders
- **Downtime**: None (backwards compatible)
- **Existing orders**: Get default values (`payment_method = 'cash'`)
- **Future orders**: Will include payment tracking

---

## Data Type Strategy

### New: Amounts as INTEGER (Whole Dinars)
```sql
orders.total = 1500  -- 1500 DZD (no decimals!)
products.price = 250 -- 250 DZD
```

### For Chargily API: Direct Use
```typescript
// Chargily DZD uses whole Dinars (not cents like USD/EUR)
const amount = order.total // 1500 (direct use, no conversion!)
```

**Why integers for DZD?**
- ✅ Algerian Dinar doesn't use decimals in practice
- ✅ Matches real-world pricing (stores show 1500 DZD, not 1500.00)
- ✅ No floating-point errors
- ✅ Chargily expects whole Dinars for DZD currency
- ✅ Simpler calculations

---

## Testing the Migrations

### 1. Check Migration Files Exist
```bash
ls -la supabase/migrations/*2025121*
```

### 2. Validate SQL Syntax (Dry Run)
```bash
# Check for syntax errors
psql --echo-errors --file=supabase/migrations/20251218_add_chargily_settings.sql
```

### 3. Apply Migrations
```bash
supabase db reset
```

### 4. Verify Tables
```bash
# Check tenants table has new columns
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c "\d tenants"

# Check payment_transactions table exists
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c "\d payment_transactions"

# Check orders table has new columns
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c "\d orders"
```

---

## Rollback Plan

If something goes wrong:

### Option A: Revert Migrations
```sql
-- Remove from tenants
ALTER TABLE tenants
  DROP COLUMN IF EXISTS chargily_api_secret_key_encrypted,
  DROP COLUMN IF EXISTS chargily_mode,
  DROP COLUMN IF EXISTS chargily_enabled,
  DROP COLUMN IF EXISTS chargily_account_email,
  DROP COLUMN IF EXISTS chargily_verified_at,
  DROP COLUMN IF EXISTS online_payments_enabled,
  DROP COLUMN IF EXISTS chargily_configured_at,
  DROP COLUMN IF EXISTS chargily_last_test_at;

-- Drop payment_transactions table
DROP TABLE IF EXISTS payment_transactions CASCADE;

-- Remove from orders
ALTER TABLE orders
  DROP COLUMN IF EXISTS payment_transaction_id,
  DROP COLUMN IF EXISTS wilaya,
  DROP COLUMN IF EXISTS commune,
  DROP COLUMN IF EXISTS payment_method;
```

### Option B: Restore from Backup
```bash
# Supabase keeps automatic backups
supabase db reset --version <previous_migration_timestamp>
```

---

## Expected Result After Migration

### Tenants Table
```sql
-- Before: 16 columns
-- After:  24 columns (+8 for Chargily)
```

### Orders Table
```sql
-- Before: 17 columns
-- After:  21 columns (+4 for payments)
```

### New Tables
```sql
payment_transactions  -- New table for payment tracking
```

### Total Tables
```sql
-- Before: 12 tables
-- After:  13 tables (+payment_transactions)
```

---

## Next Steps After Migration

1. ✅ **Migrations applied successfully** (Dec 18, 2024)
2. ⏭️ Install `@chargily/chargily-pay` package
3. ⏭️ Create encryption utilities (`lib/encryption.ts`)
4. ⏭️ Build store admin settings page
5. ⏭️ Implement payment flow

**📖 See detailed implementation guide:** [NEXT_STEPS_CHARGILY.md](NEXT_STEPS_CHARGILY.md)

---

## Summary

**Status**: ✅ **COMPLETED** (Dec 18, 2024 at 8:00 PM)

**Files Applied:**
0. `supabase/migrations/20251218000002_convert_amounts_to_integers.sql` ✅
1. `supabase/migrations/20251218000001_add_chargily_settings.sql` ✅
2. `supabase/migrations/20251218000003_create_payment_transactions.sql` ✅
3. `supabase/migrations/20251218000004_update_orders_for_payments.sql` ✅

**Impact:**
- ✅ Zero data loss
- ✅ Backwards compatible
- ✅ Applied safely to local database
- ✅ Existing features continue working
- ✅ All monetary amounts now INTEGER (whole Dinars)
- ✅ Chargily payment infrastructure ready

**Database Verification (Dec 18, 2024):**
```bash
✅ tenants.chargily_api_secret_key_encrypted EXISTS
✅ tenants.chargily_mode = 'test' (default)
✅ tenants.online_payments_enabled = false (default)
✅ payment_transactions table created (22 columns)
✅ orders.payment_transaction_id added
✅ orders.wilaya, orders.commune added
✅ products.price = INTEGER (120, 180, 300)
✅ orders.total = INTEGER
```

**Next:** Ready for Chargily implementation! See [NEXT_STEPS_CHARGILY.md](NEXT_STEPS_CHARGILY.md)
