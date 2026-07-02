# Cart Synchronization Issue

## Problem

There is currently a **disconnect between the UI cart and the database cart**:

### 🔴 Current Architecture
```
┌─────────────────┐         ┌──────────────────┐
│   ProductCard   │         │  Checkout Page   │
│                 │         │                  │
│  Adds to        │   ❌    │  Reads from      │
│  Zustand Store  │ ──┼──►  │  Database        │
│  (Client-side)  │         │  (cart_items)    │
└─────────────────┘         └──────────────────┘
                     NOT SYNCED!
```

### Issues
1. **ProductCard** uses `useCartStore` (Zustand) which only stores items **client-side**
2. **Checkout page** reads from the `cart_items` **database table**
3. Items added via the UI don't appear at checkout!

## Current Workaround

For testing, manually insert cart items into the database:

### Option 1: Use the seed script
```bash
node scripts/seed-test-cart.js
```

### Option 2: Manual SQL
```bash
docker exec supabase_db_marketplace-pwa-platform psql -U postgres -d postgres -c \
  "INSERT INTO cart_items (user_id, tenant_id, product_id, quantity) 
   VALUES ('USER_ID', 'TENANT_ID', 'PRODUCT_ID', QUANTITY)
   ON CONFLICT (user_id, product_id, tenant_id) 
   DO UPDATE SET quantity = EXCLUDED.quantity;"
```

## Solutions (Pick One)

### Solution 1: Sync on Add (Recommended)
Update `ProductCard` to call the `addToCart` server action:

```tsx
// components/shop/ProductCard.tsx
import { addToCart } from '@/app/actions/cart'

const handleAddToCart = async () => {
  if (tenantId && product.isAvailable) {
    // Add to client-side store (for immediate UI feedback)
    addItem(product, tenantId, 1)
    
    // Also sync with database (for checkout)
    await addToCart({
      product_id: product.id,
      tenant_id: tenantId,
      quantity: 1
    })
  }
}
```

### Solution 2: Sync on Checkout
When user goes to checkout, sync Zustand cart → Database:

```tsx
// app/stores/[slug]/checkout/page.tsx
// Before rendering checkout form, sync cart
const cartItems = useCartStore.getState().getTenantItems(tenantId)
for (const item of cartItems) {
  await addToCart({
    product_id: item.product.id,
    tenant_id: tenantId,
    quantity: item.quantity
  })
}
```

### Solution 3: Use Database as Single Source of Truth
Remove Zustand completely and use database cart with optimistic updates:

```tsx
// Use server actions with revalidation
await addToCart(...)
revalidatePath('/cart')
```

## Recommended Approach

**Solution 1** is recommended because:
- ✅ Immediate UI feedback (Zustand)
- ✅ Persistent cart (Database)
- ✅ Cart works across devices
- ✅ Cart survives page refresh

## Files to Update

1. `components/shop/ProductCard.tsx` - Add database sync on add/update
2. `components/shop/ProductDetailView.tsx` - Same for product detail page
3. `components/shop/CartSidebar.tsx` - Sync on quantity changes
4. `app/actions/cart.ts` - Already updated to include tenant_id ✅

## Testing

After implementing the fix:

```bash
# Test the full flow
npm test -- tests/login-and-order.spec.ts

# The test should work without needing to manually seed cart items
```

## Status

- [x] Issue identified
- [x] Database schema supports cart items
- [x] Server actions ready (`addToCart` with tenant_id)
- [ ] ProductCard integration pending
- [ ] ProductDetailView integration pending
- [ ] CartSidebar integration pending

---

**Last Updated:** October 12, 2025
**Severity:** High - Blocks checkout flow
**Priority:** High - Core functionality
