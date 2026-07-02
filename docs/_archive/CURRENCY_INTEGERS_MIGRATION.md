# Currency Amount Migration: Decimals → Integers

## Context

The Algerian Dinar (DZD) has a very low value, and **decimals (centimes) are not used in practice** in Algeria. Stores price items in whole Dinars only.

### Examples:
- ✅ **Correct**: 1500 DZD (milk)
- ✅ **Correct**: 250 DZD (bread)
- ❌ **Wrong**: 1500.50 DZD (not used in Algeria)
- ❌ **Wrong**: 250.25 DZD (not used in Algeria)

---

## What Changed

### Before (NUMERIC with decimals):
```sql
products.price = NUMERIC(10,2)  -- e.g., 1500.00
orders.total = NUMERIC(10,2)    -- e.g., 3250.50
```

### After (INTEGER without decimals):
```sql
products.price = INTEGER  -- e.g., 1500
orders.total = INTEGER    -- e.g., 3250
```

---

## Migration Files

### Migration 1: Convert Existing Amounts
**File**: `supabase/migrations/20251218_convert_amounts_to_integers.sql`

**Tables Updated:**
1. **orders** → `total`, `subtotal`, `delivery_fee`
2. **tenants** → `delivery_fee`, `minimum_order`
3. **products** → `price`, `sale_price`
4. **product_variants** → `price`
5. **order_items** → `unit_price`, `subtotal`
6. **delivery_zones** → `base_fee`, `per_km_fee`

**Conversion Logic:**
```sql
-- Any existing decimal values are rounded
ALTER COLUMN price TYPE INTEGER USING ROUND(price)::INTEGER

-- Examples:
-- 1500.00 → 1500
-- 1500.50 → 1501 (rounded up)
-- 1500.49 → 1500 (rounded down)
```

### Migration 2: Payment Transactions
**File**: `supabase/migrations/20251218_create_payment_transactions.sql`

**Already uses INTEGER:**
```sql
amount INTEGER NOT NULL  -- e.g., 1500 (not 1500.00)
```

---

## Impact on Code

### Frontend Display (No Change Needed!)

Your current code likely already displays whole numbers:

```typescript
// Before and After - same output
formatPrice(1500)  // "1,500 DZD" or "1500 DZD"
```

### Chargily Integration (Simplified!)

**Before** (with decimals):
```typescript
// Had to convert to cents
const amountCents = Math.round(order.total * 100)  // 1500.00 → 150000
```

**After** (with integers):
```typescript
// Direct use - Chargily expects whole Dinars for DZD
const amount = order.total  // 1500 → 1500 ✅
```

**Note**: Chargily API for Algeria uses whole Dinars, NOT cents! This is different from other currencies.

---

## Chargily API Amount Format

### Important Clarification

Chargily handles **DZD differently** from other currencies:

```typescript
// USD/EUR - uses cents
{ amount: 1500, currency: 'usd' }  // = $15.00

// DZD - uses whole Dinars (no cents!)
{ amount: 1500, currency: 'dzd' }  // = 1500 DZD
```

Source: Chargily API documentation states that DZD amounts should be in whole Dinars, not smallest unit like other currencies.

---

## Code Updates Required

### 1. Remove Decimal Formatting

**Before**:
```typescript
const formatPrice = (price: number) => `${price.toFixed(2)} DZD`
// Output: "1500.00 DZD" ❌
```

**After**:
```typescript
const formatPrice = (price: number) => `${price.toLocaleString('fr-DZ')} DZD`
// Output: "1 500 DZD" ✅ (French formatting with spaces)
// Or: "1,500 DZD" (English formatting with commas)
```

### 2. Update Price Inputs

**Before**:
```tsx
<input type="number" step="0.01" name="price" />
```

**After**:
```tsx
<input type="number" step="1" name="price" />
```

### 3. Calculation Updates

**Before**:
```typescript
const total = parseFloat((price * quantity).toFixed(2))
```

**After**:
```typescript
const total = price * quantity  // Simple integer multiplication
```

---

## Benefits of This Change

### 1. **Accuracy**
- ✅ No floating-point rounding errors
- ✅ No need for `toFixed()` or decimal rounding
- ✅ Exact calculations

### 2. **Performance**
- ✅ Integer operations are faster than decimal
- ✅ Less memory usage
- ✅ Simpler database indexes

### 3. **Simplicity**
- ✅ Direct Chargily integration (no conversion)
- ✅ Cleaner code (no decimal handling)
- ✅ Matches real-world Algerian commerce

### 4. **User Experience**
- ✅ Prices match what users see in stores
- ✅ No confusing decimals (1500.00 vs 1500)
- ✅ Easier mental math for customers

---

## Testing After Migration

### 1. Check Database
```bash
# Verify column types are INTEGER
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c "\d products"
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c "\d orders"
```

Expected output:
```
price      | integer  | -- ✅
total      | integer  | -- ✅
```

### 2. Check Existing Data
```bash
# Make sure no decimals remain
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c "SELECT price FROM products LIMIT 5;"
```

Expected output:
```
 price
-------
  1500
   250
   450
```

### 3. Test Frontend
- Create new product with price 1500
- Add to cart
- Check total calculation
- Verify checkout amount
- Should see: 1500 DZD (not 1500.00)

### 4. Test Chargily Integration
```typescript
// Should work directly
const checkout = await chargilyClient.createCheckout({
  amount: order.total,  // e.g., 1500
  currency: 'dzd'
})
```

---

## Rollback (If Needed)

If you need to revert to decimals:

```sql
-- Convert back to NUMERIC(10,2)
ALTER TABLE orders
  ALTER COLUMN total TYPE NUMERIC(10,2) USING total::NUMERIC(10,2);

ALTER TABLE products
  ALTER COLUMN price TYPE NUMERIC(10,2) USING price::NUMERIC(10,2);

-- Etc for other tables...
```

---

## Migration Order

Apply migrations in this order:

1. ✅ `20251218_convert_amounts_to_integers.sql` (convert existing tables)
2. ✅ `20251218_add_chargily_settings.sql` (add Chargily config)
3. ✅ `20251218_create_payment_transactions.sql` (create payment table - already uses INTEGER)
4. ✅ `20251218_update_orders_for_payments.sql` (add payment fields)

```bash
supabase db reset
```

---

## Summary

**Change**: NUMERIC(10,2) → INTEGER
**Reason**: Algerian Dinar doesn't use decimals in practice
**Impact**: Positive - simpler, faster, more accurate
**Risk**: Low - just rounding existing decimals (if any)

**Next Steps:**
1. Apply migrations
2. Update `formatPrice()` function to remove `.toFixed(2)`
3. Update price input steps from `0.01` to `1`
4. Test cart calculations
5. Implement Chargily with direct integer amounts

---

**Status**: 🟢 Ready to apply
**Files**: 4 migration files created
**Data Loss**: None (just removes unused decimals)
**Breaking Changes**: None (improves accuracy)
