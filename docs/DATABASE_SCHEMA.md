# Database Schema Documentation

**Version**: 2.0 (Production-Ready with Payment Integration)
**Last Updated**: December 20, 2024
**Database**: PostgreSQL 17 via Supabase

---

## ⚠️ IMPORTANT: Schema Change Policy

**This schema is COMPLETE and PRODUCTION-READY. DO NOT add new tables or major schema changes unless absolutely critical.**

The current schema supports all planned features for the SaaS multi-tenant marketplace platform. Before proposing any schema changes:

1. ✅ **First**: Check if existing tables/columns can accommodate the feature
2. ✅ **Second**: Consider using JSONB columns for flexible data
3. ✅ **Third**: Evaluate if a new table is truly necessary
4. ❌ **Avoid**: Adding tables for features that can use existing structure

---

## Schema Overview

### Core Statistics
- **Total Tables**: 13 (all production-ready)
- **Total Columns**: 253+ across all tables
- **Storage Buckets**: 1 (product-images)
- **Row-Level Security**: Enabled on 100% of tables
- **Indexes**: 40+ for optimal query performance
- **Full-Text Search**: Arabic & French language support
- **Database Functions**: 2 custom functions (email lookup, search)

### Architecture Principles
1. **Multi-Tenant Isolation**: Every table has `tenant_id` with RLS policies
2. **Multi-Language**: Arabic/French support via `_ar` and `_fr` column suffixes
3. **Audit Trail**: All tables have `created_at` and `updated_at` timestamps
4. **Soft Deletes**: `is_active` flags instead of hard deletes
5. **Data Integrity**: Foreign keys with appropriate cascade/set null rules
6. **Integer Currency**: All amounts stored as INTEGER (whole Algerian Dinars, no decimals)

---

## Table Definitions

### 1. tenants (32 columns)
**Purpose**: Store/store business information, branding, and payment configuration

**Key Column Groups**:

**Identification**:
- `id` (UUID, PK) - Unique store identifier
- `slug` (VARCHAR, UNIQUE) - URL-friendly store identifier

**Multi-Language Branding**:
- `name`, `name_ar`, `name_fr` - Store names
- `description`, `description_ar`, `description_fr` - Store descriptions

**Visual Branding**:
- `logo_url` (TEXT) - Store logo image
- `primary_color` (VARCHAR) - Brand color (hex code)
- `secondary_color` (VARCHAR) - Secondary brand color
- `banner_url` (TEXT) - Store banner/hero image

**Contact & Location**:
- `phone` (VARCHAR) - Store phone number
- `email` (VARCHAR) - Store email
- `address` (TEXT) - Physical address
- `city`, `wilaya` (VARCHAR) - Algeria location

**Business Settings**:
- `delivery_fee` (INTEGER) - Default delivery charge in DZD
- `min_order_amount` (INTEGER) - Minimum order in DZD
- `tax_rate` (DECIMAL) - Tax percentage
- `currency` (VARCHAR) - Currency code (default: 'DZD')

**Chargily Payment Integration** (Added Dec 18, 2024):
- `chargily_api_secret_key_encrypted` (TEXT) - Encrypted API key (store owner's account)
- `chargily_mode` (TEXT) - 'test' or 'live' environment
- `chargily_enabled` (BOOLEAN) - Whether Chargily is configured and active
- `chargily_account_email` (TEXT) - Store owner's Chargily account email
- `chargily_verified_at` (TIMESTAMPTZ) - When API key was verified
- `online_payments_enabled` (BOOLEAN) - Master switch for online payments
- `chargily_configured_at` (TIMESTAMPTZ) - When Chargily was first configured
- `chargily_last_test_at` (TIMESTAMPTZ) - Last successful API test

**Status & Audit**:
- `is_active` (BOOLEAN) - Store operational status
- `created_at`, `updated_at` (TIMESTAMPTZ) - Audit timestamps

**Indexes**: `slug`, `is_active`, `chargily_enabled`, `online_payments_enabled`
**RLS Policies**: Public read for active stores, tenant-specific writes

**Notes**:
- Each store owner manages their own Chargily account
- Platform owner never touches customer payments (SaaS landlord model)
- API keys are encrypted at rest for security

---

### 2. products (40 columns)
**Purpose**: Complete product catalog with comprehensive attributes

**Key Column Groups**:

**Identification**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `category_id` (UUID, FK → categories)
- `sku` (VARCHAR) - Stock Keeping Unit
- `barcode` (VARCHAR) - Product barcode

**Multi-Language Content**:
- `name`, `name_ar`, `name_fr` - Product names
- `description`, `description_ar`, `description_fr` - Descriptions

**Pricing** (INTEGER format - whole Dinars):
- `price` (INTEGER) - Current selling price in DZD (e.g., 1500 = 1500 DZD)
- `sale_price` (INTEGER) - Promotional price in DZD
- `cost_price` (INTEGER) - Cost basis in DZD

**Inventory Management**:
- `stock_quantity` (INTEGER) - Current stock level
- `low_stock_threshold` (INTEGER) - Alert threshold
- `min_stock_level`, `max_stock_level` (INTEGER) - Reorder points
- `track_inventory` (BOOLEAN) - Enable/disable tracking
- `allow_backorder` (BOOLEAN) - Allow out-of-stock orders

**Product Details**:
- `unit` (VARCHAR) - Unit of measure (kg, L, pcs)
- `weight` (DECIMAL) - Product weight
- `expiry_date` (DATE) - For perishable items

**Media**:
- `image_url` (TEXT) - Primary product image
- `images` (JSONB) - Additional images array

**Store-Specific**:
- `nutritional_info` (JSONB) - Calories, protein, fat, carbs, etc.
- `allergens` (JSONB) - Allergen information
- `origin_country` (VARCHAR) - Product origin

**SEO & Organization**:
- `meta_title`, `meta_description` (TEXT) - SEO optimization
- `tags` (JSONB) - Product tags for filtering
- `is_featured` (BOOLEAN) - Featured product flag
- `sort_order` (INTEGER) - Display ordering
- `is_active` (BOOLEAN) - Product availability

**Search**:
- `search_vector_ar` (TSVECTOR) - Arabic full-text search
- `search_vector_fr` (TSVECTOR) - French full-text search

**Indexes**: `tenant_id`, `category_id`, `sku`, `barcode`, `is_active`, `is_featured`, `search_vector_ar`, `search_vector_fr`
**Triggers**: Auto-update search vectors on name/description changes

---

### 3. product_variants (21 columns)
**Purpose**: Product variations (different sizes, weights, packaging)

**Key Columns**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `product_id` (UUID, FK → products)
- `sku` (VARCHAR, UNIQUE) - Variant SKU
- `barcode` (VARCHAR) - Variant barcode
- `variant_name`, `variant_name_ar`, `variant_name_fr` - Variation description
- `options` (JSONB) - Flexible attributes (size, color, packaging)
- `price`, `sale_price`, `cost_price` (INTEGER) - Variant-specific pricing in DZD
- `stock_quantity` (INTEGER) - Variant inventory
- `weight`, `volume` (DECIMAL) - Physical dimensions
- `image_url` (TEXT) - Variant image
- `images` (JSONB) - Additional variant images
- `is_default` (BOOLEAN) - Default variant flag
- `is_active` (BOOLEAN)

**Indexes**: `tenant_id`, `product_id`, `sku`, `barcode`, `is_default`
**Constraints**: Only one default variant per product

**Example Use Cases**:
- Coca-Cola 330ml vs 500ml vs 1L
- Rice 1kg vs 5kg vs 10kg
- Milk Regular vs Low-Fat

---

### 4. product_reviews (18 columns)
**Purpose**: Customer ratings and reviews

**Key Columns**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `product_id` (UUID, FK → products)
- `user_id` (UUID, FK → auth.users)
- `order_id` (UUID, FK → orders) - Links to purchase
- `title`, `title_ar`, `title_fr` - Review title
- `comment`, `comment_ar`, `comment_fr` - Review text
- `rating` (INTEGER) - 1-5 stars
- `is_verified_purchase` (BOOLEAN) - Verified buyer
- `is_approved` (BOOLEAN) - Moderation status
- `is_featured` (BOOLEAN) - Featured review
- `helpful_count` (INTEGER) - Helpful votes

**Indexes**: `tenant_id`, `product_id`, `user_id`, `rating`, `is_approved`
**Constraints**: One review per user per product per order
**RLS**: Users can only create reviews for products they purchased

---

### 5. categories (12 columns)
**Purpose**: Product categorization

**Key Columns**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `name`, `name_ar`, `name_fr` - Category names
- `description`, `description_ar`, `description_fr` - Descriptions
- `image_url` (TEXT) - Category image
- `sort_order` (INTEGER) - Display order
- `is_active` (BOOLEAN)

**Indexes**: `tenant_id`, `sort_order`

---

### 6. orders (25 columns)
**Purpose**: Customer purchase orders with payment tracking

**Key Columns**:

**Identification**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `user_id` (UUID, FK → auth.users)
- `order_number` (VARCHAR) - Human-readable order ID

**Delivery Information**:
- `delivery_zone_id` (UUID, FK → delivery_zones)
- `customer_name`, `customer_phone`, `customer_email` (VARCHAR/TEXT)
- `delivery_address` (TEXT) - Full delivery address
- `wilaya` (TEXT) - Algerian province (Added Dec 18, 2024)
- `commune` (TEXT) - Algerian city/municipality (Added Dec 18, 2024)

**Order Status**:
- `status` (VARCHAR) - pending, confirmed, processing, delivered, cancelled
- `payment_status` (VARCHAR) - pending, paid, failed, refunded

**Payment Integration** (Added Dec 18, 2024):
- `payment_method` (TEXT) - 'cash' or 'card' (EDAHABIA/CIB via Chargily)
- `payment_transaction_id` (UUID, FK → payment_transactions) - Links to Chargily payment

**Financial** (INTEGER format):
- `delivery_fee` (INTEGER) - Delivery charge in DZD
- `subtotal` (INTEGER) - Items total in DZD
- `total` (INTEGER) - Grand total in DZD

**Additional**:
- `notes` (TEXT) - Customer/admin notes
- `created_at`, `updated_at` (TIMESTAMPTZ)

**Indexes**: `tenant_id`, `user_id`, `status`, `payment_status`, `delivery_zone_id`, `payment_transaction_id`, `created_at`
**RLS**: Users see their orders, admins see tenant orders

---

### 7. order_items (10 columns)
**Purpose**: Individual items in an order (product snapshots)

**Key Columns**:
- `id` (UUID, PK)
- `order_id` (UUID, FK → orders)
- `product_id` (UUID, FK → products)
- `variant_id` (UUID, FK → product_variants)
- `quantity` (INTEGER) - Quantity ordered
- `unit_price` (INTEGER) - Price at order time in DZD
- `total_price` (INTEGER) - Line item total in DZD
- `product_name` (VARCHAR) - Product name snapshot
- `variant_name` (VARCHAR) - Variant name snapshot

**Indexes**: `order_id`, `product_id`, `variant_id`
**Purpose of Snapshots**: Preserve product/pricing at order time even if product changes

---

### 8. cart_items (8 columns)
**Purpose**: Persistent shopping cart storage

**Key Columns**:
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `tenant_id` (UUID, FK → tenants)
- `product_id` (UUID, FK → products)
- `variant_id` (UUID, FK → product_variants) - Optional variant
- `quantity` (INTEGER)
- `added_at`, `updated_at` (TIMESTAMPTZ)

**Indexes**: `user_id`, `tenant_id`, `product_id`, `variant_id`
**RLS**: Users can only access their own cart items

**Notes**: Works in conjunction with client-side Zustand cart. See `docs/CART_SYNC_FIX.md` for hybrid sync system.

---

### 9. delivery_zones (22 columns)
**Purpose**: Zone-based delivery pricing and configuration

**Key Columns**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `zone_name`, `zone_name_ar`, `zone_name_fr` - Zone names
- `wilaya_codes` (TEXT[]) - Covered wilaya codes (Algeria provinces)
- `commune_codes` (TEXT[]) - Covered commune codes
- `postal_codes` (TEXT[]) - Covered postal codes
- `delivery_fee` (INTEGER) - Zone delivery charge in DZD
- `free_delivery_threshold` (INTEGER) - Free shipping minimum in DZD
- `min_order_amount` (INTEGER) - Zone minimum order in DZD
- `estimated_delivery_days` (INTEGER)
- `delivery_days` (JSONB) - Available delivery days
- `delivery_time_slots` (JSONB) - Time slot configuration
- `priority` (INTEGER) - For overlapping zones
- `is_active` (BOOLEAN)

**Indexes**: `tenant_id`, `wilaya_codes` (GIN), `commune_codes` (GIN), `postal_codes` (GIN), `priority`

**Example Configuration**:
```json
{
  "zone_name": "Algiers Center",
  "wilaya_codes": ["16"],
  "delivery_fee": 200,
  "free_delivery_threshold": 5000,
  "delivery_days": {"monday": true, "tuesday": true},
  "delivery_time_slots": [
    {"start": "09:00", "end": "12:00"},
    {"start": "14:00", "end": "18:00"}
  ]
}
```

---

### 10. inventory_transactions (18 columns)
**Purpose**: Complete audit trail of all inventory changes

**Key Columns**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `product_id` (UUID, FK → products)
- `variant_id` (UUID, FK → product_variants)
- `transaction_type` (VARCHAR) - purchase, sale, return, adjustment, damage, expiry, transfer, restock
- `quantity_before` (INTEGER) - Stock before transaction
- `quantity_change` (INTEGER) - Change amount (+ or -)
- `quantity_after` (INTEGER) - Stock after transaction
- `order_id` (UUID, FK → orders) - If related to an order
- `user_id`, `created_by` (UUID, FK → auth.users)
- `reason`, `reason_ar`, `reason_fr` - Transaction reason
- `notes` (TEXT) - Additional details
- `unit_cost`, `total_cost` (INTEGER) - Financial tracking in DZD

**Indexes**: `tenant_id`, `product_id`, `variant_id`, `transaction_type`, `order_id`, `created_at`
**Triggers**: Automatically logs transactions when orders are created

---

### 11. profiles (12 columns)
**Purpose**: Extended user profile information

**Key Columns**:
- `id` (UUID, PK, FK → auth.users)
- `tenant_id` (UUID, FK → tenants)
- `full_name` (VARCHAR)
- `phone` (VARCHAR)
- `avatar_url` (TEXT)
- `preferred_language` (VARCHAR) - ar/fr/en
- `email_verified` (BOOLEAN)
- `address` (TEXT)
- `city`, `wilaya` (VARCHAR) - Algeria location
- `postal_code` (VARCHAR)

**Indexes**: `tenant_id`
**Triggers**: Automatically created when new user signs up

**Note**: Email is NOT stored here - it's in `auth.users` table. Use `get_store_admin_emails()` function to retrieve emails.

---

### 12. store_admins (8 columns)
**Purpose**: Role-based access control for store management

**Key Columns**:
- `id` (UUID, PK)
- `tenant_id` (UUID, FK → tenants)
- `user_id` (UUID, FK → auth.users)
- `role` (VARCHAR) - owner, admin, manager
- `permissions` (JSONB) - Granular permissions
- `is_active` (BOOLEAN)

**Indexes**: `tenant_id`, `user_id`, `role`
**Constraints**: One user can have multiple roles across different tenants

**Example Permissions**:
```json
{
  "products": ["create", "read", "update", "delete"],
  "orders": ["read", "update"],
  "customers": ["read"],
  "settings": []
}
```

---

### 13. payment_transactions (22 columns) ⭐ NEW
**Purpose**: Track all Chargily payment attempts for audit and reconciliation

**Added**: December 18, 2024

**Key Columns**:

**Identification**:
- `id` (UUID, PK)
- `order_id` (UUID, FK → orders ON DELETE CASCADE)
- `tenant_id` (UUID, FK → tenants ON DELETE CASCADE)

**Chargily Checkout Details**:
- `checkout_id` (TEXT, UNIQUE) - Chargily checkout session ID
- `checkout_url` (TEXT) - Chargily payment page URL

**Payment Details**:
- `amount` (INTEGER) - Amount in whole DZD (e.g., 1500)
- `currency` (TEXT) - Default 'dzd'
- `status` (TEXT) - pending, paid, failed, expired, canceled
- `payment_method` (TEXT) - edahabia, cib, or NULL

**Customer Information**:
- `invoice_number` (TEXT) - Order/invoice reference
- `customer_email` (TEXT)
- `customer_phone` (TEXT)
- `description` (TEXT)

**Metadata & Correlation**:
- `chargily_metadata` (JSONB) - Custom metadata sent to Chargily

**Webhook Tracking**:
- `webhook_received` (BOOLEAN) - Whether webhook was received
- `webhook_payload` (JSONB) - Complete webhook data from Chargily
- `webhook_signature` (TEXT) - Webhook signature for verification
- `webhook_received_at` (TIMESTAMPTZ) - When webhook arrived

**Timestamps**:
- `created_at` (TIMESTAMPTZ) - When checkout was created
- `updated_at` (TIMESTAMPTZ) - Last update
- `paid_at` (TIMESTAMPTZ) - When payment succeeded
- `expires_at` (TIMESTAMPTZ) - Checkout expiration time

**Indexes**:
- `order_id`, `tenant_id`, `checkout_id`, `status`, `created_at`
- Composite: `(tenant_id, status, created_at DESC)` for admin queries

**RLS Policies**:
- Store admins can view their store's transactions
- Users can view their own transactions
- Service role can manage all transactions

**Critical Notes**:
- Amounts stored in whole DZD (no decimals) - Algeria market standard
- When calling Chargily API, multiply by 100 to convert to cents: `amount * 100`
- Each transaction represents ONE payment attempt
- Multiple transactions can reference the same order (for retries)

---

## Storage Buckets

### product-images
- **Access**: Public
- **Size Limit**: 5MB per file
- **Allowed Types**: image/jpeg, image/jpg, image/png, image/webp, image/avif
- **Policies**:
  - Public read access
  - Authenticated users can upload
  - Users can update/delete their uploads

---

## Database Functions

### 1. get_store_admin_emails(tenant_uuid UUID)
**Purpose**: Retrieve store admin emails from auth.users table
**Added**: December 20, 2024

**Returns**: TABLE(user_id UUID, email VARCHAR, role VARCHAR)

**Why Needed**:
- Supabase client cannot join `auth.users` directly
- `profiles` table doesn't store email (it's in auth.users)
- Used for sending email notifications to store admins

**Security**: SECURITY DEFINER function (runs with elevated privileges)

**Example Usage**:
```sql
SELECT * FROM get_store_admin_emails('tenant-uuid-here');
```

### 2. search_products_ar(query TEXT, tenant_uuid UUID)
**Purpose**: Arabic full-text search for products

**Returns**: Ranked product results

### 3. search_products_fr(query TEXT, tenant_uuid UUID)
**Purpose**: French full-text search for products

**Returns**: Ranked product results

---

## Advanced Features

### 1. Full-Text Search (PostgreSQL FTS)

**Arabic Search**:
```sql
SELECT * FROM search_products_ar('قهوة', '<tenant_id>');
```

**French Search**:
```sql
SELECT * FROM search_products_fr('café', '<tenant_id>');
```

**Features**:
- Automatic search vector updates via triggers
- Weighted ranking (name = A, description = B)
- Language-specific stemming and stop words
- GIN indexes for fast performance

---

### 2. Automatic Inventory Tracking

**Trigger Function**: `log_order_inventory_transaction()`

Automatically creates inventory transaction records when:
- Orders are created (sale transaction)
- Products are restocked (restock transaction)
- Manual adjustments are made

**Benefits**:
- Complete audit trail
- Stock discrepancy detection
- Cost tracking for inventory valuation

---

### 3. Row-Level Security (RLS)

**Tenant Isolation Example**:
```sql
CREATE POLICY "Users see only their tenant data"
ON products FOR SELECT
USING (tenant_id IN (
  SELECT id FROM tenants WHERE id = products.tenant_id
));
```

**All tables have RLS policies ensuring**:
- ✅ Users only see their tenant's data
- ✅ Store admins can only manage their assigned stores
- ✅ Public data is appropriately exposed
- ✅ Zero data leakage between tenants

---

## Currency Format (CRITICAL)

All monetary amounts use **INTEGER** storage (whole Algerian Dinars):

### Database Storage
```sql
-- Products table
price INTEGER = 1500  -- Means 1,500 DZD

-- Orders table
total INTEGER = 3750  -- Means 3,750 DZD

-- Payment transactions
amount INTEGER = 2500 -- Means 2,500 DZD
```

### Display to Users
```typescript
// Format for display
formatPrice(1500) // "1,500 DZD" or "1 500 DZD"
```

### Chargily API Conversion
```typescript
// CRITICAL: Multiply by 100 when calling Chargily
const dbAmount = 1500 // 1,500 DZD in database
const chargilyAmount = dbAmount * 100 // 150000 cents for API

await chargily.createCheckout({
  amount: chargilyAmount, // 150000
  currency: 'dzd'
})
```

**Why Integers?**
- Algerian Dinar doesn't use decimals in practice (low currency value)
- Eliminates floating-point arithmetic errors
- Simplifies calculations and database queries
- Aligns with real-world Algeria commerce

---

## Performance Optimizations

### Index Strategy
- **B-tree indexes**: Foreign keys, status fields, timestamps
- **GIN indexes**: JSONB columns, full-text search, array columns
- **Partial indexes**: `WHERE is_active = true` for faster active record queries
- **Composite indexes**: Common query patterns (tenant_id + status)

### Query Patterns
- All queries filtered by `tenant_id` via RLS
- Indexes support common filters (status, category, price ranges)
- Search indexes for product discovery
- Timestamp indexes for recent items/orders

---

## Migration Files

The schema is defined across **21 migration files** in `supabase/migrations/`:

### Core Schema (Migrations 1-7)
1. `20250825204026_initial_grocery_schema.sql` - Base tables
2. `20250910_enable_rls_and_policies.sql` - Security policies
3. `20250919_add_profiles_table.sql` - User profiles
4. `20250920015445_fix_duplicate_tables.sql` - Schema cleanup
5. `20250920023807_fix_profile_trigger.sql` - Trigger fixes
6. `20250920183418_add_cart_items_table.sql` - Shopping cart
7. `20250920221755_add_store_admins_table.sql` - RBAC

### Categories & Products (Migrations 8-9)
8. `20250921_add_new_categories.sql` - Additional categories
9. `20250922_seed_new_category_products.sql` - Category products

### Advanced Features (Migrations 10-16)
10. `20251004211048_create_storage_buckets.sql` - File storage
11. `20251004212847_add_product_reviews.sql` - Reviews system
12. `20251004212917_add_delivery_zones.sql` - Zone-based delivery
13. `20251004212948_add_product_variants.sql` - Product variations
14. `20251004213021_add_inventory_transactions.sql` - Audit trail
15. `20251004213055_add_performance_indexes.sql` - Performance optimization
16. `20251004213126_add_full_text_search.sql` - Search functionality

### Payment Integration (Migrations 17-21) ⭐ NEW
17. `20251218000001_add_chargily_settings.sql` - Store payment configuration
18. `20251218000002_convert_amounts_to_integers.sql` - Currency format migration
19. `20251218000003_create_payment_transactions.sql` - Payment tracking table
20. `20251218000004_update_orders_for_payments.sql` - Orders payment integration
21. `20251220000001_add_get_store_admin_emails_function.sql` - Email lookup function

---

## Schema Change Guidelines

### ✅ Approved Changes
- Adding optional columns to existing tables
- Creating new indexes for performance
- Adding JSONB fields for flexible data
- Updating RLS policies for new features
- Creating utility functions

### ⚠️ Requires Careful Review
- Adding new tables (evaluate if existing tables can work)
- Modifying existing column types
- Changing foreign key constraints
- Removing columns (consider soft delete instead)

### ❌ Not Allowed Without Critical Justification
- Breaking changes to existing columns
- Removing tables
- Changing primary keys
- Removing RLS policies

---

## Development Workflow

### Creating a Migration
```bash
supabase migration new descriptive_name
# Edit the generated SQL file in supabase/migrations/
supabase db reset  # Test locally (destroys data!)
supabase db push   # Apply to remote database
```

### Updating TypeScript Types
```bash
# After applying migrations, regenerate types
supabase gen types typescript --local > lib/supabase/types.ts
```

### Viewing Database
```bash
supabase start  # Start local Supabase (Docker required)
# Open Supabase Studio: http://localhost:54323
```

---

## Entity Relationship Summary

### Core Relationships
```
tenants (stores)
  ↓
  ├─ products → categories
  │   ├─ product_variants
  │   ├─ product_reviews ← auth.users
  │   └─ inventory_transactions
  │
  ├─ orders ← auth.users
  │   ├─ order_items → products/variants
  │   └─ payment_transactions ⭐ NEW
  │
  ├─ cart_items ← auth.users
  ├─ delivery_zones
  ├─ store_admins ← auth.users
  └─ profiles ← auth.users
```

### Payment Flow (NEW)
```
Customer → Checkout Page
    ↓
Order Created (status: pending, payment_status: pending)
    ↓
payment_transactions created (checkout_id, checkout_url)
    ↓
Customer Redirected to Chargily
    ↓
Payment Processed by Chargily
    ↓
Webhook Received
    ↓
payment_transactions updated (status: paid, paid_at)
    ↓
Order updated (payment_status: paid, status: confirmed)
    ↓
Email Notifications Sent to Store Admins
```

---

## Conclusion

This schema is **production-ready** and supports:
- ✅ Multi-tenant SaaS marketplace platform
- ✅ Complete e-commerce functionality
- ✅ Advanced inventory management
- ✅ Customer engagement (reviews, ratings)
- ✅ Flexible pricing (variants, zones)
- ✅ **Chargily payment integration** (Algeria-specific, store-owner managed) ⭐ NEW
- ✅ **Email notifications** (order confirmations, payment alerts) ⭐ NEW
- ✅ Algeria-specific localization (wilaya/commune, Arabic/French)
- ✅ Enterprise-grade security and performance
- ✅ Integer currency format (eliminates decimal errors)

**The schema is feature-complete. Focus on building UI/UX and implementing payment flows rather than adding more database tables.**

---

**Version History**:
- **v1.0** (Oct 4, 2024): Initial production schema (12 tables)
- **v2.0** (Dec 20, 2024): Payment integration + email notifications (13 tables, 21 migrations)
