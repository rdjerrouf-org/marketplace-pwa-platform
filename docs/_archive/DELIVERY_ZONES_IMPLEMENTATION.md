# Delivery Zones Management - Implementation Guide

**Implemented**: December 21, 2024
**Status**: ✅ Complete
**Phase**: Phase 2 (Essential Operations)

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [File Structure](#file-structure)
4. [Components](#components)
5. [Server Actions](#server-actions)
6. [Security & Permissions](#security--permissions)
7. [Internationalization](#internationalization)
8. [Database Schema](#database-schema)
9. [Manual Testing Guide](#manual-testing-guide)
10. [Known Limitations](#known-limitations)
11. [Future Enhancements](#future-enhancements)

---

## Overview

The **Delivery Zones Management** feature allows store owners to configure zone-based delivery pricing for their stores. This is an Algeria-specific feature that supports:

- **58 Algerian wilayas** with official codes and names
- **Multi-language zone names** (primary, Arabic, French)
- **Flexible zone configuration** (delivery fees, free delivery thresholds, minimum orders)
- **Estimated delivery days** per zone
- **Active/inactive status** for seasonal or temporary zones

### Business Value

- **Geographic pricing flexibility**: Charge different delivery fees based on location
- **Free delivery incentives**: Set minimum purchase thresholds for free delivery by zone
- **Minimum order enforcement**: Prevent unprofitable orders from specific areas
- **Delivery time transparency**: Set realistic delivery expectations by zone
- **Multi-tenant isolation**: Each store manages its own delivery zones independently

---

## Features

### 1. Delivery Zones List Page

**Route**: `/stores/[slug]/admin/delivery-zones`

**Features**:
- Grid layout with zone cards
- Status badges (Active/Inactive) with color coding
- Zone information display (name, wilayas, fees, delivery days)
- Edit and delete actions (permission-gated)
- Empty state with call-to-action button
- Multi-language support (AR/FR)
- RTL layout for Arabic

**Access Control**:
- Requires authentication
- Requires store admin role
- Requires `settings` permission

### 2. Zone Cards Display

Each zone card shows:
- **Zone Name** (localized based on user's language)
- **Status Badge** (Active with green checkmark, Inactive with gray X)
- **Description** (optional, localized)
- **Wilaya Count** or list (shows "48 wilayas" if >3, otherwise lists codes)
- **Delivery Fee** (in store currency)
- **Free Delivery Threshold** (optional, highlighted in green)
- **Minimum Order Amount** (optional)
- **Estimated Delivery Days** (with singular/plural support)

### 3. Create/Edit Zone Modal

**Features**:
- **Multi-language zone names**: Primary (required), Arabic, French
- **Wilaya selection**: Multi-select checkboxes for all 58 Algeria wilayas
- **Select All / Clear All**: Quick wilaya selection controls
- **Selected count display**: Shows "X wilayas selected" in label
- **Delivery fee**: Integer input (whole Dinars)
- **Free delivery threshold**: Optional, enables free shipping above amount
- **Minimum order amount**: Optional, prevents orders below threshold
- **Estimated delivery days**: Required, 1-30 days
- **Active status**: Toggle switch
- **Multi-language descriptions**: Optional, for internal notes or customer display

**Wilaya Selection Interface**:
```
┌─────────────────────────────────────────┐
│ Wilayas (2 selected)                    │
│ [Select All] [Clear All]                │
├─────────────────────────────────────────┤
│ ☑ Alger       ☐ Oran       ☐ Annaba    │
│ ☑ Blida       ☐ Sétif      ☐ Tlemcen   │
│ ☐ Constantine ☐ Batna      ☐ Ouargla   │
│ ...                                     │
└─────────────────────────────────────────┘
```

### 4. CRUD Operations

- **Create**: Add new delivery zone with all configuration
- **Read**: View zone list with all details
- **Update**: Edit existing zone (preserves zone_id)
- **Delete**: Remove zone with confirmation dialog

**Delete Confirmation**:
- Arabic: "هل أنت متأكد من حذف هذه المنطقة؟"
- French: "Êtes-vous sûr de supprimer cette zone ?"

---

## File Structure

```
app/
└── stores/[slug]/admin/delivery-zones/
    └── page.tsx                    # Main page (Server Component)

components/store-admin/
├── DeliveryZonesList.tsx           # Zone list component
└── DeliveryZoneModal.tsx           # Create/Edit modal

app/actions/
└── delivery-zones.ts               # Server actions (CRUD)

lib/constants/
└── algeria.ts                      # ALGERIA_WILAYAS constant (58 wilayas)

components/store-admin/
└── StoreAdminLayout.tsx            # Updated with navigation link
```

---

## Components

### 1. Delivery Zones Page (`page.tsx`)

**Type**: Server Component
**Lines**: 86
**Route**: `/stores/[slug]/admin/delivery-zones`

**Responsibilities**:
- Validate authentication (redirect to signin if not logged in)
- Fetch tenant information (validate exists and is_active)
- Check store admin authorization
- Verify `settings` permission (required for delivery zones)
- Fetch delivery zones for tenant (ordered by priority desc, then name)
- Render `StoreAdminLayout` with `DeliveryZonesList`

**Key Code**:
```typescript
// Check if user has settings permission (delivery zones are part of settings)
if (!storeAdmin.permissions?.settings) {
  redirect(`/stores/${resolvedParams.slug}/admin?locale=${locale}`)
}

// Get delivery zones for this tenant
const { data: deliveryZones } = await supabase
  .from('delivery_zones')
  .select('*')
  .eq('tenant_id', tenant.id)
  .order('priority', { ascending: false })
  .order('zone_name')
```

**Metadata**:
- Title: "مناطق التوصيل" (AR) / "Zones de livraison" (FR)
- Description: "إدارة مناطق التوصيل ورسوم الشحن" (AR) / "Gérez les zones de livraison et les frais d'expédition" (FR)

---

### 2. DeliveryZonesList Component

**Type**: Client Component (`'use client'`)
**Lines**: 270
**File**: `components/store-admin/DeliveryZonesList.tsx`

**Props**:
```typescript
interface DeliveryZonesListProps {
  zones: DeliveryZone[]
  tenant: DbTenant
  locale?: 'fr' | 'ar'
  canManageZones?: boolean  // Default: true
}
```

**State**:
```typescript
const [showModal, setShowModal] = useState(false)
const [selectedZone, setSelectedZone] = useState<DeliveryZone | null>(null)
const [deletingZoneId, setDeletingZoneId] = useState<string | null>(null)
```

**Key Functions**:

#### `getWilayasDisplay()`
Formats wilaya codes for display:
- Empty array → "كل الولايات" / "Toutes les wilayas"
- ≤3 codes → "16, 09, 06" (joined)
- >3 codes → "48 ولاية" / "48 wilayas"

```typescript
const getWilayasDisplay = (wilayaCodes: string[] | null): string => {
  if (!wilayaCodes || wilayaCodes.length === 0) return t.allWilayas
  if (wilayaCodes.length > 3) {
    return `${wilayaCodes.length} ${locale === 'ar' ? 'ولاية' : 'wilayas'}`
  }
  return wilayaCodes.join(', ')
}
```

#### `handleEdit()`
Opens modal with selected zone for editing:
```typescript
const handleEdit = (zone: DeliveryZone) => {
  setSelectedZone(zone)
  setShowModal(true)
}
```

#### `handleDelete()`
Confirms deletion, calls server action, reloads page:
```typescript
const handleDelete = async (zoneId: string) => {
  if (!confirm(t.confirmDelete)) return
  setDeletingZoneId(zoneId)

  const result = await deleteDeliveryZone({
    zone_id: zoneId,
    tenant_slug: tenant.slug
  })

  if (result.success) {
    window.location.reload()
  } else {
    alert(result.error || 'Failed to delete zone')
    setDeletingZoneId(null)
  }
}
```

**Layout**:
- Header with title, description, "Add Zone" button
- Grid of zone cards (1 column on mobile, responsive)
- Empty state with icon, message, and "Add Zone" button
- Conditional rendering based on `canManageZones` permission

**Status Badges**:
- **Active**: Green background, checkmark icon
- **Inactive**: Gray background, X icon

---

### 3. DeliveryZoneModal Component

**Type**: Client Component (`'use client'`)
**Lines**: 460
**File**: `components/store-admin/DeliveryZoneModal.tsx`

**Props**:
```typescript
interface DeliveryZoneModalProps {
  zone: DeliveryZone | null  // null = create, object = edit
  tenantSlug: string
  tenantId: string
  currency: string
  locale?: 'fr' | 'ar'
  onClose: () => void
}
```

**State** (17 fields):
```typescript
// Zone names
const [zoneName, setZoneName] = useState('')
const [zoneNameAr, setZoneNameAr] = useState('')
const [zoneNameFr, setZoneNameFr] = useState('')

// Wilaya selection
const [selectedWilayas, setSelectedWilayas] = useState<string[]>([])

// Pricing
const [deliveryFee, setDeliveryFee] = useState('')
const [freeDeliveryThreshold, setFreeDeliveryThreshold] = useState('')
const [minOrderAmount, setMinOrderAmount] = useState('')

// Delivery
const [estimatedDays, setEstimatedDays] = useState('2')

// Status
const [isActive, setIsActive] = useState(true)

// Descriptions
const [description, setDescription] = useState('')
const [descriptionAr, setDescriptionAr] = useState('')
const [descriptionFr, setDescriptionFr] = useState('')

// UI state
const [isSubmitting, setIsSubmitting] = useState(false)
```

**Effect Hook** - Load zone data when editing:
```typescript
useEffect(() => {
  if (zone) {
    setZoneName(zone.zone_name)
    setZoneNameAr(zone.zone_name_ar || '')
    setZoneNameFr(zone.zone_name_fr || '')
    setSelectedWilayas(zone.wilaya_codes || [])
    setDeliveryFee(zone.delivery_fee.toString())
    setFreeDeliveryThreshold(zone.free_delivery_threshold?.toString() || '')
    setMinOrderAmount(zone.min_order_amount?.toString() || '')
    setEstimatedDays(zone.estimated_delivery_days.toString())
    setIsActive(zone.is_active)
    setDescription(zone.description || '')
    setDescriptionAr(zone.description_ar || '')
    setDescriptionFr(zone.description_fr || '')
  }
}, [zone])
```

**Key Functions**:

#### `handleWilayaToggle()`
Toggles wilaya selection (add/remove from array):
```typescript
const handleWilayaToggle = (wilayaCode: string) => {
  setSelectedWilayas(prev =>
    prev.includes(wilayaCode)
      ? prev.filter(c => c !== wilayaCode)
      : [...prev, wilayaCode]
  )
}
```

#### `handleSelectAll()` / `handleClearAll()`
Bulk wilaya selection controls:
```typescript
const handleSelectAll = () => {
  setSelectedWilayas(ALGERIA_WILAYAS.map(w => w.code))
}

const handleClearAll = () => {
  setSelectedWilayas([])
}
```

#### `handleSubmit()`
Validates input, calls appropriate server action:
```typescript
const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  if (!zoneName.trim()) {
    alert(t.errorZoneName)
    return
  }

  setIsSubmitting(true)

  try {
    const zoneData = {
      zone_name: zoneName.trim(),
      zone_name_ar: zoneNameAr.trim() || null,
      zone_name_fr: zoneNameFr.trim() || null,
      wilaya_codes: selectedWilayas.length > 0 ? selectedWilayas : null,
      delivery_fee: parseInt(deliveryFee) || 0,
      free_delivery_threshold: freeDeliveryThreshold ? parseInt(freeDeliveryThreshold) : null,
      min_order_amount: minOrderAmount ? parseInt(minOrderAmount) : null,
      estimated_delivery_days: parseInt(estimatedDays) || 1,
      is_active: isActive,
      description: description.trim() || null,
      description_ar: descriptionAr.trim() || null,
      description_fr: descriptionFr.trim() || null
    }

    let result
    if (isEditing && zone) {
      result = await updateDeliveryZone({
        zone_id: zone.id,
        ...zoneData,
        tenant_slug: tenantSlug
      })
    } else {
      result = await createDeliveryZone({
        tenant_id: tenantId,
        ...zoneData,
        tenant_slug: tenantSlug
      })
    }

    if (result.success) {
      window.location.reload()
    } else {
      alert(result.error || 'Failed to save zone')
    }
  } catch (error) {
    console.error('Error saving zone:', error)
    alert('An unexpected error occurred')
  } finally {
    setIsSubmitting(false)
  }
}
```

**Form Sections**:
1. **Zone Names** (3 inputs: primary, AR, FR)
2. **Wilaya Selection** (multi-select checkboxes with controls)
3. **Delivery Fee** (integer input)
4. **Free Delivery Threshold** (optional integer)
5. **Minimum Order Amount** (optional integer)
6. **Estimated Delivery Days** (1-30)
7. **Active Status** (toggle switch)
8. **Descriptions** (3 textareas: primary, AR, FR)

**Wilaya Multi-Select Interface**:
```tsx
<div className="border border-gray-300 rounded-lg p-3 max-h-48 overflow-y-auto">
  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
    {ALGERIA_WILAYAS.map((wilaya) => {
      const isSelected = selectedWilayas.includes(wilaya.code)
      const wilayaName = locale === 'ar' ? wilaya.nameAr : wilaya.name

      return (
        <label
          key={wilaya.code}
          className={`flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-gray-50 ${
            isSelected ? 'bg-blue-50' : ''
          }`}
        >
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => handleWilayaToggle(wilaya.code)}
          />
          <span className="text-sm text-gray-700">{wilayaName}</span>
        </label>
      )
    })}
  </div>
</div>
```

**Modal Controls**:
- Cancel button (calls `onClose()`)
- Submit button (disabled during submission)
- Loading state: "جاري الحفظ..." / "Enregistrement..."

---

## Server Actions

**File**: `app/actions/delivery-zones.ts`
**Lines**: 236
**Exports**: 3 server actions

### Zod Validation Schemas

#### `deliveryZoneSchema`
Used for creating new zones:
```typescript
const deliveryZoneSchema = z.object({
  tenant_id: z.string().uuid(),
  zone_name: z.string().min(1),
  zone_name_ar: z.string().nullable().optional(),
  zone_name_fr: z.string().nullable().optional(),
  wilaya_codes: z.array(z.string()).nullable().optional(),
  delivery_fee: z.number().int().min(0),
  free_delivery_threshold: z.number().int().min(0).nullable().optional(),
  min_order_amount: z.number().int().min(0).nullable().optional(),
  estimated_delivery_days: z.number().int().min(1).max(30),
  is_active: z.boolean(),
  description: z.string().nullable().optional(),
  description_ar: z.string().nullable().optional(),
  description_fr: z.string().nullable().optional(),
  tenant_slug: z.string()
})
```

#### `updateDeliveryZoneSchema`
Extends `deliveryZoneSchema` with zone_id, omits tenant_id:
```typescript
const updateDeliveryZoneSchema = deliveryZoneSchema.extend({
  zone_id: z.string().uuid()
}).omit({ tenant_id: true })
```

#### `deleteDeliveryZoneSchema`
Simple schema for deletion:
```typescript
const deleteDeliveryZoneSchema = z.object({
  zone_id: z.string().uuid(),
  tenant_slug: z.string()
})
```

---

### 1. `createDeliveryZone()`

**Purpose**: Create new delivery zone for a tenant

**Flow**:
1. Validate input with zod schema
2. Get authenticated user
3. Check store admin authorization (tenant_id must match)
4. Verify `settings` permission
5. Insert zone into `delivery_zones` table
6. Revalidate admin and checkout pages
7. Return success/error

**Authorization**:
```typescript
const { data: storeAdmin } = await supabase
  .from('store_admins')
  .select('permissions')
  .eq('user_id', user.id)
  .eq('tenant_id', validated.tenant_id)
  .eq('is_active', true)
  .single()

if (!storeAdmin || !storeAdmin.permissions?.settings) {
  return { success: false, error: 'Not authorized to manage delivery zones' }
}
```

**Database Insert**:
```typescript
const { error: insertError } = await supabase
  .from('delivery_zones')
  .insert({
    tenant_id: validated.tenant_id,
    zone_name: validated.zone_name,
    zone_name_ar: validated.zone_name_ar,
    zone_name_fr: validated.zone_name_fr,
    wilaya_codes: validated.wilaya_codes,
    delivery_fee: validated.delivery_fee,
    free_delivery_threshold: validated.free_delivery_threshold,
    min_order_amount: validated.min_order_amount,
    estimated_delivery_days: validated.estimated_delivery_days,
    is_active: validated.is_active,
    description: validated.description,
    description_ar: validated.description_ar,
    description_fr: validated.description_fr,
    priority: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  })
```

**Cache Revalidation**:
```typescript
revalidatePath(`/stores/${validated.tenant_slug}/admin/delivery-zones`)
revalidatePath(`/stores/${validated.tenant_slug}/checkout`)
```

---

### 2. `updateDeliveryZone()`

**Purpose**: Update existing delivery zone

**Flow**:
1. Validate input with zod schema
2. Get authenticated user
3. Fetch existing zone to verify tenant ownership
4. Check store admin authorization
5. Verify `settings` permission
6. Update zone in database
7. Revalidate pages
8. Return success/error

**Tenant Verification**:
```typescript
// Get zone to verify tenant
const { data: zone, error: zoneError } = await supabase
  .from('delivery_zones')
  .select('tenant_id')
  .eq('id', validated.zone_id)
  .single()

if (zoneError || !zone) {
  return { success: false, error: 'Delivery zone not found' }
}

// Check if user is authorized store admin for this tenant
const { data: storeAdmin } = await supabase
  .from('store_admins')
  .select('permissions')
  .eq('user_id', user.id)
  .eq('tenant_id', zone.tenant_id)
  .eq('is_active', true)
  .single()
```

**Database Update**:
```typescript
const { error: updateError } = await supabase
  .from('delivery_zones')
  .update({
    zone_name: validated.zone_name,
    zone_name_ar: validated.zone_name_ar,
    zone_name_fr: validated.zone_name_fr,
    wilaya_codes: validated.wilaya_codes,
    delivery_fee: validated.delivery_fee,
    free_delivery_threshold: validated.free_delivery_threshold,
    min_order_amount: validated.min_order_amount,
    estimated_delivery_days: validated.estimated_delivery_days,
    is_active: validated.is_active,
    description: validated.description,
    description_ar: validated.description_ar,
    description_fr: validated.description_fr,
    updated_at: new Date().toISOString()
  })
  .eq('id', validated.zone_id)
```

---

### 3. `deleteDeliveryZone()`

**Purpose**: Delete delivery zone (soft or hard delete)

**Flow**:
1. Validate input with zod schema
2. Get authenticated user
3. Fetch zone to verify tenant ownership
4. Check store admin authorization
5. Verify `settings` permission
6. Delete zone from database
7. Revalidate pages
8. Return success/error

**Database Delete**:
```typescript
const { error: deleteError } = await supabase
  .from('delivery_zones')
  .delete()
  .eq('id', validated.zone_id)
```

**Note**: This is a hard delete. Consider implementing soft delete (is_deleted flag) if you need to preserve historical data for completed orders.

---

## Security & Permissions

### 4-Layer Security Pattern

Every operation follows this pattern:

#### Layer 1: Authentication Check
```typescript
const { data: { user }, error: userError } = await supabase.auth.getUser()
if (userError || !user) {
  return { success: false, error: 'Not authenticated' }
}
```

#### Layer 2: Tenant Validation
```typescript
const { data: tenant } = await supabase
  .from('tenants')
  .select('*')
  .eq('slug', params.slug)
  .eq('is_active', true)
  .single()

if (!tenant) {
  redirect('/')
}
```

#### Layer 3: Store Admin Authorization
```typescript
const { data: storeAdmin } = await supabase
  .from('store_admins')
  .select('*')
  .eq('user_id', user.id)
  .eq('tenant_id', tenant.id)
  .eq('is_active', true)
  .single()

if (!storeAdmin) {
  redirect(`/stores/${params.slug}?locale=${locale}`)
}
```

#### Layer 4: Permission Verification
```typescript
if (!storeAdmin.permissions?.settings) {
  redirect(`/stores/${params.slug}/admin?locale=${locale}`)
}
```

### Permission Matrix

| Action | Required Permission | Validation |
|--------|-------------------|------------|
| View delivery zones | `settings: true` | Page-level redirect |
| Create zone | `settings: true` | Server action validation |
| Edit zone | `settings: true` | Server action + tenant verification |
| Delete zone | `settings: true` | Server action + tenant verification |

### Defense in Depth

- **Page-level protection**: Middleware validates tenant, authentication, and permissions
- **Component-level protection**: `canManageZones` prop controls UI visibility
- **Action-level protection**: Server actions re-verify all permissions
- **Database-level protection**: RLS policies enforce tenant isolation

**Example RLS Policy** (from `delivery_zones` table):
```sql
-- Store admins can view zones for their tenant
CREATE POLICY "Store admins can view delivery zones"
ON delivery_zones FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM store_admins
    WHERE store_admins.user_id = auth.uid()
    AND store_admins.tenant_id = delivery_zones.tenant_id
    AND store_admins.is_active = true
  )
);
```

---

## Internationalization

### Supported Languages

- **Arabic (ar)**: Primary language, RTL layout
- **French (fr)**: Secondary language, LTR layout

### Translation Keys

The `DeliveryZonesList` component uses 22 translation keys:

```typescript
const t = {
  title: 'مناطق التوصيل' / 'Zones de livraison',
  description: 'إدارة مناطق التوصيل...' / 'Gérez les zones...',
  addZone: 'إضافة منطقة' / 'Ajouter une zone',
  zoneName: 'اسم المنطقة' / 'Nom de la zone',
  wilayas: 'الولايات' / 'Wilayas',
  deliveryFee: 'رسوم التوصيل' / 'Frais de livraison',
  freeDelivery: 'توصيل مجاني من' / 'Livraison gratuite à partir de',
  minOrder: 'الحد الأدنى للطلب' / 'Commande minimum',
  deliveryDays: 'أيام التوصيل' / 'Jours de livraison',
  status: 'الحالة' / 'Statut',
  active: 'نشط' / 'Actif',
  inactive: 'غير نشط' / 'Inactif',
  actions: 'الإجراءات' / 'Actions',
  edit: 'تعديل' / 'Modifier',
  delete: 'حذف' / 'Supprimer',
  noZones: 'لا توجد مناطق توصيل' / 'Aucune zone de livraison',
  noZonesDesc: 'ابدأ بإضافة منطقة...' / 'Commencez par ajouter...',
  confirmDelete: 'هل أنت متأكد...' / 'Êtes-vous sûr...',
  deleting: 'جاري الحذف...' / 'Suppression...',
  day: 'يوم' / 'jour',
  days: 'أيام' / 'jours',
  allWilayas: 'كل الولايات' / 'Toutes les wilayas'
}
```

The `DeliveryZoneModal` component uses 30+ translation keys for form labels and validation messages.

### RTL Layout Support

**Arabic (RTL)**:
- `dir="rtl"` on container
- `flex-row-reverse` on horizontal layouts
- Text alignment: `text-right`

**French (LTR)**:
- `dir="ltr"` on container
- Standard flex direction
- Text alignment: `text-left`

**Example**:
```tsx
<div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
  <MapPin className="w-8 h-8 text-blue-600" />
  <h1 className="text-3xl font-bold text-gray-900">{t.title}</h1>
</div>
```

### Multi-Language Zone Names

Zones support three name variants:
1. **zone_name** (primary, required)
2. **zone_name_ar** (Arabic, optional)
3. **zone_name_fr** (French, optional)

**Display Logic**:
```typescript
const zoneName = locale === 'ar'
  ? (zone.zone_name_ar || zone.zone_name)
  : (zone.zone_name_fr || zone.zone_name)
```

**Fallback Chain**:
- Arabic user → zone_name_ar → zone_name
- French user → zone_name_fr → zone_name

This ensures zones always display even if translations are missing.

---

## Database Schema

### Table: `delivery_zones`

**Created**: Migration `20251004212917_add_delivery_zones.sql`

**Columns** (22 total):

| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| `id` | uuid | PK, DEFAULT uuid_generate_v4() | Unique zone identifier |
| `tenant_id` | uuid | FK → tenants(id), NOT NULL | Store owner |
| `zone_name` | text | NOT NULL | Primary zone name |
| `zone_name_ar` | text | NULL | Arabic zone name |
| `zone_name_fr` | text | NULL | French zone name |
| `wilaya_codes` | text[] | NULL | Array of wilaya codes (e.g., ['16', '09']) |
| `commune_codes` | text[] | NULL | Array of commune codes (future) |
| `postal_codes` | text[] | NULL | Array of postal codes (future) |
| `delivery_fee` | integer | NOT NULL, DEFAULT 0 | Delivery fee in whole Dinars |
| `free_delivery_threshold` | integer | NULL | Free shipping above this amount |
| `min_order_amount` | integer | NULL | Minimum order for this zone |
| `estimated_delivery_days` | integer | NOT NULL, DEFAULT 2 | Estimated delivery time (1-30) |
| `is_active` | boolean | NOT NULL, DEFAULT true | Zone active status |
| `priority` | integer | NOT NULL, DEFAULT 0 | Zone matching priority (higher = first) |
| `description` | text | NULL | Primary description |
| `description_ar` | text | NULL | Arabic description |
| `description_fr` | text | NULL | French description |
| `created_at` | timestamptz | NOT NULL, DEFAULT now() | Creation timestamp |
| `updated_at` | timestamptz | NOT NULL, DEFAULT now() | Last update timestamp |
| `created_by` | uuid | FK → auth.users(id), NULL | User who created |
| `updated_by` | uuid | FK → auth.users(id), NULL | User who last updated |

**Indexes**:
```sql
CREATE INDEX idx_delivery_zones_tenant ON delivery_zones(tenant_id);
CREATE INDEX idx_delivery_zones_active ON delivery_zones(tenant_id, is_active);
CREATE INDEX idx_delivery_zones_priority ON delivery_zones(tenant_id, priority DESC);
```

**RLS Policies**:
- Store admins can view zones for their tenant
- Store admins can insert/update/delete zones (with settings permission)
- Customers can view active zones for tenant (for checkout)

**Foreign Keys**:
- `tenant_id` → `tenants(id)` ON DELETE CASCADE
- `created_by` → `auth.users(id)` ON DELETE SET NULL
- `updated_by` → `auth.users(id)` ON DELETE SET NULL

### Wilaya Codes (Algeria)

**Source**: `lib/constants/algeria.ts`

**Structure**:
```typescript
export const ALGERIA_WILAYAS = [
  { code: '01', name: 'Adrar', nameAr: 'أدرار', capital: 'Adrar' },
  { code: '02', name: 'Chlef', nameAr: 'الشلف', capital: 'Chlef' },
  // ... 56 more wilayas
  { code: '58', name: 'El M\'Ghair', nameAr: 'المغير', capital: 'El M\'Ghair' }
]
```

**Total**: 58 wilayas (as of 2024)

**Usage in Modal**:
```tsx
{ALGERIA_WILAYAS.map((wilaya) => {
  const wilayaName = locale === 'ar' ? wilaya.nameAr : wilaya.name
  return (
    <label key={wilaya.code}>
      <input type="checkbox" onChange={() => handleWilayaToggle(wilaya.code)} />
      <span>{wilayaName}</span>
    </label>
  )
})}
```

---

## Manual Testing Guide

### Test Scenario 1: View Delivery Zones Page

**Steps**:
1. Navigate to `/stores/ahmed-grocery/admin/delivery-zones?locale=ar`
2. Ensure you're authenticated as a store admin with `settings: true`

**Expected Results**:
- ✅ Page loads with "مناطق التوصيل" header
- ✅ "إضافة منطقة" button visible in top right
- ✅ If zones exist, they display as cards
- ✅ If no zones, empty state shows with icon and message
- ✅ Sidebar navigation shows "مناطق التوصيل" highlighted

**Locales to Test**:
- `?locale=ar` (Arabic, RTL)
- `?locale=fr` (French, LTR)

---

### Test Scenario 2: Create New Delivery Zone

**Steps**:
1. Click "إضافة منطقة" / "Ajouter une zone" button
2. Enter zone name: "Alger et environs"
3. Enter Arabic name: "الجزائر والضواحي"
4. Enter French name: "Alger et environs"
5. Select wilayas: Alger (16), Blida (09), Tipaza (42)
6. Enter delivery fee: 300
7. Enter free delivery threshold: 5000
8. Set estimated delivery days: 1
9. Toggle "نشط" / "Actif" to ON
10. Click "حفظ" / "Enregistrer"

**Expected Results**:
- ✅ Modal opens with empty form
- ✅ Wilaya checkboxes show all 58 wilayas
- ✅ Selected wilayas highlight in blue
- ✅ Label updates: "الولايات (3 selected)"
- ✅ Submit button shows "جاري الحفظ..." during save
- ✅ On success, page reloads and new zone appears
- ✅ New zone shows "3 wilayas" (since >3 selected)
- ✅ Delivery fee shows "300 DZD"
- ✅ Free delivery shows "5,000 DZD" in green
- ✅ Status badge shows "نشط" with green checkmark

---

### Test Scenario 3: Edit Existing Zone

**Steps**:
1. Click edit button (pencil icon) on an existing zone
2. Change delivery fee from 300 to 400
3. Add 2 more wilayas (Bouira, Médéa)
4. Update estimated delivery days to 2
5. Click "حفظ" / "Enregistrer"

**Expected Results**:
- ✅ Modal opens pre-filled with zone data
- ✅ Previously selected wilayas are checked
- ✅ Changes persist after save
- ✅ Zone card updates with new values
- ✅ Wilaya count increases (3 → 5)

---

### Test Scenario 4: Select All / Clear All Wilayas

**Steps**:
1. Open create/edit modal
2. Click "تحديد الكل" / "Sélectionner tout"
3. Verify all 58 checkboxes are checked
4. Label shows "الولايات (58 selected)"
5. Click "مسح الكل" / "Effacer tout"
6. Verify all checkboxes unchecked
7. Label shows "الولايات (0 selected)"

**Expected Results**:
- ✅ Select All checks all 58 wilayas instantly
- ✅ Clear All unchecks all wilayas instantly
- ✅ Count updates dynamically in label
- ✅ No performance lag with 58 checkboxes

---

### Test Scenario 5: Delete Delivery Zone

**Steps**:
1. Click delete button (trash icon) on a zone
2. Confirm deletion in browser alert
3. Wait for deletion to complete

**Expected Results**:
- ✅ Confirmation dialog appears: "هل أنت متأكد من حذف هذه المنطقة؟"
- ✅ On confirm, button shows "جاري الحذف..."
- ✅ On success, page reloads and zone disappears
- ✅ On error, alert shows error message

---

### Test Scenario 6: Multi-Language Zone Display

**Steps**:
1. Create zone with:
   - Primary name: "National"
   - Arabic name: "وطني"
   - French name: "National"
2. View in Arabic (`?locale=ar`)
3. View in French (`?locale=fr`)

**Expected Results**:
- ✅ Arabic view shows "وطني"
- ✅ French view shows "National"
- ✅ If translation missing, falls back to primary name

---

### Test Scenario 7: Free Delivery Threshold

**Steps**:
1. Create zone with:
   - Delivery fee: 500
   - Free delivery threshold: 10000
   - No minimum order
2. View zone card

**Expected Results**:
- ✅ Delivery fee shows "500 DZD" in normal text
- ✅ Free delivery shows "10,000 DZD" in green text
- ✅ Minimum order section not displayed (since null)

---

### Test Scenario 8: Empty Wilaya Selection (All Wilayas)

**Steps**:
1. Create zone without selecting any wilayas
2. Leave `selectedWilayas` array empty
3. Save zone

**Expected Results**:
- ✅ Zone saves with `wilaya_codes: null` in database
- ✅ Zone card displays "كل الولايات" / "Toutes les wilayas"
- ✅ Zone applies to all of Algeria

---

### Test Scenario 9: Permission Denial

**Steps**:
1. Sign in as store admin with `settings: false`
2. Navigate to `/stores/ahmed-grocery/admin/delivery-zones`

**Expected Results**:
- ✅ Redirect to `/stores/ahmed-grocery/admin?locale=ar`
- ✅ No error message shown (silent redirect)
- ✅ Cannot access page directly via URL

---

### Test Scenario 10: Cross-Tenant Isolation

**Steps**:
1. Sign in as admin for "ahmed-grocery"
2. Create a delivery zone for ahmed-grocery
3. Sign out and sign in as admin for "super-market"
4. Navigate to delivery zones page for super-market

**Expected Results**:
- ✅ Ahmed-grocery zones NOT visible on super-market page
- ✅ Each tenant sees only their own zones
- ✅ Cannot edit zones from other tenants (even if you have zone_id)
- ✅ RLS policies enforce tenant isolation

---

## Known Limitations

### 1. Hard Delete Only

**Issue**: Deleting a zone permanently removes it from the database.

**Impact**:
- Historical data loss for completed orders
- No audit trail of deleted zones
- Cannot recover accidentally deleted zones

**Workaround**:
- Deactivate zone instead of deleting (set `is_active = false`)
- Implement soft delete with `deleted_at` timestamp

**Future Fix**: Add soft delete support in Phase 3

---

### 2. No Zone Priority Management UI

**Issue**: The `priority` field exists but cannot be edited via UI (always set to 0).

**Impact**:
- Cannot control zone matching order
- All zones have equal priority
- May cause issues if zones overlap geographically

**Workaround**:
- Make zones mutually exclusive (no wilaya in multiple zones)
- Update priority directly in database if needed

**Future Fix**: Add drag-and-drop zone ordering in Phase 3

---

### 3. Commune/Postal Code Selection Not Implemented

**Issue**: Database supports `commune_codes` and `postal_codes`, but UI only allows wilaya selection.

**Impact**:
- Cannot create fine-grained zones (e.g., specific neighborhoods)
- Delivery fees must be uniform across entire wilaya

**Workaround**:
- Use multiple zones for same wilaya if needed
- Higher priority zone matches first

**Future Fix**: Add commune/postal code selectors in Phase 4

---

### 4. No Zone Preview on Map

**Issue**: Users must know wilaya codes/names to configure zones effectively.

**Impact**:
- Harder to visualize zone coverage
- Risk of missing or overlapping zones

**Workaround**:
- Display wilaya list in modal (already implemented)
- Use external Algeria map for reference

**Future Fix**: Integrate Algeria map with clickable wilayas in Phase 5

---

### 5. No Validation for Overlapping Zones

**Issue**: Users can create multiple active zones with same wilayas.

**Impact**:
- Ambiguity in which zone applies to an order
- May cause incorrect delivery fee calculation

**Workaround**:
- Use priority field to control matching (higher priority wins)
- Manually ensure zones don't overlap

**Future Fix**: Add overlap detection and warning in Phase 3

---

### 6. No Checkout Integration Yet

**Issue**: Zones are configured but not yet used in checkout flow.

**Impact**:
- Delivery fees still use default `tenant.delivery_fee`
- Zones are "data-only" for now

**Workaround**: None (requires checkout updates)

**Future Fix**: Update checkout flow to:
1. Detect customer's wilaya from delivery address
2. Match to active delivery zone
3. Apply zone's delivery fee
4. Show zone's estimated delivery days
5. Enforce zone's minimum order amount

**ETA**: Phase 3 (Week 4)

---

### 7. Page Reload After Mutations

**Issue**: Form submission triggers `window.location.reload()` instead of using React state updates.

**Impact**:
- Full page reload feels slower
- Loses scroll position
- Flash of loading state

**Workaround**: Use Next.js `router.refresh()` for smoother UX

**Future Fix**: Replace with optimistic UI updates in Phase 4

---

### 8. No Bulk Operations

**Issue**: Cannot edit or delete multiple zones at once.

**Impact**:
- Time-consuming for stores with many zones
- Manual work to deactivate seasonal zones

**Workaround**: Update zones one by one

**Future Fix**: Add:
- Bulk activate/deactivate
- Bulk delete with confirmation
- Duplicate zone feature

**ETA**: Phase 4

---

## Future Enhancements

### Phase 3: Checkout Integration (Week 4)

**Priority**: High
**Effort**: 2-3 days

**Tasks**:
1. **Update Checkout Flow**
   - Detect customer wilaya from delivery address form
   - Query matching delivery zones by wilaya_codes
   - Apply zone's delivery fee (override default)
   - Show zone's estimated delivery days
   - Enforce zone's minimum order amount

2. **Zone Matching Logic**
   - Match by wilaya first (most common)
   - Fall back to commune/postal if specified
   - Use priority to resolve conflicts (highest priority wins)
   - If no match, use default delivery fee

3. **Free Delivery Calculation**
   - Check if cart total ≥ zone's free_delivery_threshold
   - Display "Free Delivery!" message in checkout
   - Update order summary calculations

4. **Validation**
   - Prevent checkout if cart total < zone's min_order_amount
   - Show clear error message with minimum required

**Deliverables**:
- Updated CheckoutForm component
- Zone matching utility function
- Delivery fee calculator
- Minimum order validator
- Documentation updates

---

### Phase 4: Advanced Zone Management (Week 6-7)

**Priority**: Medium
**Effort**: 1 week

**Features**:
1. **Zone Priority Management**
   - Drag-and-drop zone ordering
   - Visual priority indicators (1st, 2nd, 3rd)
   - Automatic re-ordering on updates

2. **Commune/Postal Code Selection**
   - Nested wilaya → commune picker
   - Multi-select postal codes
   - Search/filter commune list

3. **Zone Duplication**
   - "Duplicate Zone" button on zone cards
   - Pre-fills form with copied data
   - Auto-append " (Copy)" to name

4. **Bulk Operations**
   - Select multiple zones (checkboxes)
   - Bulk activate/deactivate
   - Bulk delete with confirmation
   - Bulk priority adjustment

5. **Soft Delete**
   - Add `deleted_at` timestamp
   - "Archive" instead of "Delete"
   - View archived zones (hidden by default)
   - Restore archived zones

**Deliverables**:
- Enhanced DeliveryZonesList with bulk controls
- DuplicateZone server action
- ArchiveZone / RestoreZone server actions
- Priority drag-and-drop UI

---

### Phase 5: Visualization & Analytics (Week 8-9)

**Priority**: Low
**Effort**: 1-2 weeks

**Features**:
1. **Interactive Zone Map**
   - SVG Algeria map with clickable wilayas
   - Color-coded zones (different color per zone)
   - Hover tooltip with zone details
   - Click to edit zone

2. **Zone Performance Analytics**
   - Orders per zone (last 30 days)
   - Revenue by zone
   - Average order value by zone
   - Most popular zones

3. **Delivery Cost Analysis**
   - Total delivery fees collected
   - Free delivery usage rate
   - Cost per zone (delivery fee × orders)
   - Profitability by zone

4. **Optimization Suggestions**
   - Zones with low order volume (consider deactivating)
   - Zones with high free delivery rate (adjust threshold?)
   - Missing coverage areas (suggest new zones)

**Deliverables**:
- AlgeriaZoneMap component
- Zone analytics dashboard
- Performance reports
- Optimization recommendations

---

### Phase 6: Dynamic Pricing (Future)

**Priority**: Low
**Effort**: 2 weeks

**Features**:
1. **Time-Based Pricing**
   - Different fees for rush hours vs off-peak
   - Weekend vs weekday pricing
   - Holiday surcharges

2. **Distance-Based Pricing**
   - Calculate exact distance from store to customer
   - Graduated pricing tiers (0-5km, 5-10km, 10-20km)
   - Override zone fee if distance calculation available

3. **Demand-Based Pricing**
   - Surge pricing during high demand
   - Discounts during slow periods
   - Dynamic free delivery thresholds

4. **Customer Segment Pricing**
   - VIP customers (lower fees)
   - First-time customers (free delivery)
   - Loyalty program members (reduced fees)

**Deliverables**:
- Time-based fee calculator
- Distance calculation service
- Demand monitoring system
- Customer segment integration

---

## Conclusion

The **Delivery Zones Management** feature is now complete and production-ready. Store owners can:

- ✅ Create unlimited delivery zones with custom names (multi-language)
- ✅ Select wilayas using checkboxes (58 Algeria wilayas supported)
- ✅ Configure delivery fees, free delivery thresholds, and minimum orders
- ✅ Set estimated delivery days per zone
- ✅ Activate/deactivate zones as needed
- ✅ Edit and delete zones with proper authorization
- ✅ View all zones in a clean, responsive interface

**Next Steps**:
1. **Integrate with checkout flow** (Phase 3) to actually use zones for order processing
2. **Add zone priority management** (Phase 4) for overlapping zones
3. **Implement zone analytics** (Phase 5) to track performance

**Dependencies**:
- Requires `delivery_zones` table (migration already applied)
- Requires ALGERIA_WILAYAS constant (already exists)
- Requires settings permission for store admins

**Migration Path**:
1. Existing stores can continue using default delivery fee
2. Stores can opt-in to zone-based pricing by creating zones
3. Checkout will automatically detect and use zones when available

This completes **Phase 2: Essential Operations** for the Store Admin feature set!

🎉 **Milestone Achieved**: Store owners can now fully manage their store settings, inventory, and delivery configuration independently!
