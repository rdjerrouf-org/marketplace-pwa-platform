# Multi-Tenant Branding & Customization

## 🎨 Overview

Yes! Your platform is designed as a **multi-tenant grocery platform** where **each store gets their own branded app experience** with:

- ✅ **Custom Logo** - Upload store-specific logos
- ✅ **Primary Color/Theme** - Each store can have their own brand color
- ✅ **Multi-language Names** - Store names in Arabic, French, and English
- ✅ **Unique URL** - Each store gets `/stores/their-slug`
- ✅ **Independent Products** - Each store manages their own products
- ✅ **Separate Settings** - Delivery fees, minimum orders, currency, etc.
- ✅ **Isolated Data** - Complete data isolation using Row Level Security (RLS)

## 🏪 Tenant Schema

Each tenant (store) has these customizable fields:

```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY,
  slug VARCHAR(50) UNIQUE,              -- URL identifier (e.g., 'ahmed-grocery')
  
  -- Store Names (Multi-language)
  name VARCHAR(100),                    -- Primary name
  name_ar VARCHAR(100),                 -- Arabic name (بقالة أحمد)
  name_fr VARCHAR(100),                 -- French name (Épicerie Ahmed)
  
  -- Branding
  logo_url TEXT,                        -- Store logo URL
  primary_color VARCHAR(7),             -- Brand color (#10B981)
  
  -- Contact Info
  contact_phone VARCHAR(20),
  contact_email VARCHAR(100),
  address TEXT,
  
  -- Business Settings
  delivery_fee DECIMAL(10,2),           -- Default: 200 DZD
  minimum_order DECIMAL(10,2),          -- Default: 1000 DZD
  currency VARCHAR(3),                  -- Default: 'DZD'
  
  -- Status
  is_active BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

## 🎯 Current Branding Features

### 1. **Custom Logo** (Ready - Just needs upload)
```tsx
// Displayed in multiple places:
- Homepage store cards
- Store header
- Sidebar
- Admin dashboard
```

**Current Status:** Schema ready, but no logos uploaded yet
```bash
# Check current logos
docker exec supabase_db_grocery-pwa-platform psql -U postgres -d postgres \
  -c "SELECT slug, name, logo_url FROM tenants;"
```

### 2. **Primary Color** (✅ Working)
Each store has a unique brand color used for:
- Buttons and CTAs
- Active navigation items
- Store cards on homepage
- Admin interface highlights

**Examples:**
- Ahmed Grocery: `#10B981` (Green)
- Carrefour: `#10B981` (Currently green, can be red `#E74C3C`)

### 3. **Multi-language Names** (✅ Working)
Each store can have names in:
- **English/Primary** (`name`): "Ahmed Grocery Store"
- **French** (`name_fr`): "Épicerie Ahmed"
- **Arabic** (`name_ar`): "بقالة أحمد"

Users see the appropriate name based on their language preference.

## 📝 How to Create a New Tenant

### Option 1: Admin UI (Easiest)
1. Go to `/admin/stores`
2. Click "Create New Store"
3. Fill in the form:
   - Slug (URL identifier)
   - Store names (English, French, Arabic)
   - Primary color
   - Business settings
4. Submit!

### Option 2: CLI Script
```bash
# Edit scripts/create-tenant.js with your store details
node scripts/create-tenant.js
```

### Option 3: Direct SQL
```sql
INSERT INTO tenants (
  slug, name, name_fr, name_ar, 
  primary_color, delivery_fee, minimum_order
) VALUES (
  'my-store', 
  'My Store Name',
  'Mon Magasin',
  'متجري',
  '#3B82F6',  -- Blue color
  200,        -- 200 DZD delivery
  1000        -- 1000 DZD minimum
);
```

## 🖼️ Adding Store Logos

### Method 1: Upload to Supabase Storage (Recommended)
```bash
# 1. Upload logo via Supabase Storage UI or API
# 2. Get the public URL
# 3. Update tenant

docker exec supabase_db_grocery-pwa-platform psql -U postgres -d postgres -c \
  "UPDATE tenants SET logo_url = 'https://your-supabase-url/storage/v1/object/public/logos/store-logo.png' 
   WHERE slug = 'ahmed-grocery';"
```

### Method 2: External URL
```sql
UPDATE tenants 
SET logo_url = 'https://example.com/path/to/logo.png'
WHERE slug = 'your-store-slug';
```

## 🎨 Customizing Brand Colors

```sql
-- Update primary color for a store
UPDATE tenants 
SET primary_color = '#E74C3C'  -- Red for Carrefour
WHERE slug = 'carrefour';

-- Popular brand colors:
-- Green:  #10B981 (Default)
-- Blue:   #3B82F6
-- Red:    #E74C3C
-- Orange: #F97316
-- Purple: #8B5CF6
```

## 🌍 Multi-Language Support

Each tenant can have localized names that automatically display based on user's language preference:

```tsx
// User selects language (ar/fr)
// System automatically shows:
locale === 'ar' ? tenant.name_ar : tenant.name_fr

// Examples:
// EN: "Ahmed Grocery Store"
// FR: "Épicerie Ahmed"  
// AR: "بقالة أحمد"
```

## 🔒 Data Isolation

Each tenant's data is completely isolated:

### Row Level Security (RLS) Policies
```sql
-- Products are isolated by tenant_id
CREATE POLICY "products_tenant_isolation" ON products
FOR SELECT USING (tenant_id = current_tenant_id());

-- Orders belong to specific tenants
CREATE POLICY "orders_tenant_isolation" ON orders
FOR SELECT USING (tenant_id = current_tenant_id());

-- Categories are tenant-specific
CREATE POLICY "categories_tenant_isolation" ON categories
FOR SELECT USING (tenant_id = current_tenant_id());
```

## 📊 Current Tenants

Check your current tenants:
```bash
docker exec supabase_db_grocery-pwa-platform psql -U postgres -d postgres -c \
  "SELECT slug, name, name_ar, name_fr, primary_color, is_active FROM tenants;"
```

**Current Setup:**
1. **Ahmed Grocery** (`/stores/ahmed-grocery`)
   - Color: Green (#10B981)
   - Name (AR): بقالة أحمد
   - Name (FR): Épicerie Ahmed

2. **Carrefour** (`/stores/carrefour`)
   - Color: Green (#10B981) 
   - Can be changed to Red (#E74C3C)

## 🚀 Complete Branding Setup Checklist

For each new tenant:

- [ ] Create tenant record with unique slug
- [ ] Set multi-language names (name, name_ar, name_fr)
- [ ] Choose primary color
- [ ] Upload and set logo_url
- [ ] Configure business settings (delivery_fee, minimum_order)
- [ ] Set up categories
- [ ] Add products
- [ ] Test the store at `/stores/your-slug`

## 🎯 Example: Adding a Fully Branded Store

```sql
-- 1. Create the tenant
INSERT INTO tenants (
  slug, name, name_fr, name_ar,
  logo_url, primary_color,
  contact_phone, contact_email, address,
  delivery_fee, minimum_order, currency
) VALUES (
  'monoprix-alger',
  'Monoprix Alger',
  'Monoprix Alger',
  'مونوبري الجزائر',
  'https://your-cdn.com/monoprix-logo.png',
  '#FF4B4B',  -- Monoprix Red
  '+213 21 123 456',
  'contact@monoprix-alger.dz',
  'Centre Commercial Ardis, Hydra, Alger',
  300,  -- 300 DZD delivery
  1500, -- 1500 DZD minimum
  'DZD'
) RETURNING id;

-- 2. Add categories for this tenant
INSERT INTO categories (tenant_id, name, name_ar, name_fr, slug) VALUES
  ('TENANT_ID_HERE', 'Dairy', 'ألبان', 'Produits laitiers', 'dairy'),
  ('TENANT_ID_HERE', 'Fruits', 'فواكه', 'Fruits', 'fruits');

-- 3. Access your new store
-- Visit: http://localhost:3001/stores/monoprix-alger
```

## 📱 White-Label Capabilities

The platform supports **white-label** deployments where each tenant appears as a standalone app:

### Current Features:
- ✅ Unique URLs per tenant
- ✅ Custom branding (colors, logos)
- ✅ Multi-language support
- ✅ Independent product catalogs
- ✅ Separate order management
- ✅ Isolated customer data

### Future Enhancements:
- [ ] Custom domains (e.g., `ahmed-grocery.com` → `/stores/ahmed-grocery`)
- [ ] Custom PWA manifests per tenant
- [ ] Tenant-specific email templates
- [ ] Custom checkout flow per tenant
- [ ] Loyalty programs per tenant

## 🛠️ Tools & Scripts

### Check Tenant Branding
```bash
# View all tenant branding details
node scripts/check-tenants.js
```

### Update Tenant Logo
```bash
# Upload logo and update tenant
node scripts/update-tenant-logo.js --slug ahmed-grocery --logo ./logo.png
```

### Clone Tenant (Copy settings to new store)
```bash
# Create new tenant based on existing one
node scripts/clone-tenant.js --from ahmed-grocery --to my-new-store
```

## 📚 Related Documentation

- [Database Schema](./DATABASE_SCHEMA.md)
- [Multi-Tenant Architecture](./.claude/prompts/tenant.md)
- [Admin Interface Guide](./ADMIN_GUIDE.md)
- [Localization Guide](./LOCALIZATION.md)

---

**Summary:** Yes! Each store owner can have their own fully branded app with custom logo, colors, and names. The platform is designed from the ground up as a multi-tenant system with complete data isolation and customization capabilities. 🎨🏪
