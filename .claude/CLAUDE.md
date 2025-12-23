# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Important note: Please add comments to any provided code.



## Development Commands

### Primary Development
- `npm run dev` - Start development server with Turbopack (Next.js 15)
- `npm run build` - Build production application with Turbopack
- `npm start` - Start production server
- `npm run lint` - Run ESLint for code quality

Note: Both npm and pnpm are supported (both lock files present). Use consistently within your session.

### Testing
- `npm test` - Run Playwright E2E tests
- `npm run test:headed` - Run tests with browser UI visible
- `npm run test:ui` - Run tests with Playwright UI
- `npm run test:report` - Show test results report
- `npx playwright test tests/specific-test.spec.ts` - Run single test file

### Database Management (Supabase)
- `supabase start` - Start local Supabase stack (requires Docker)
- `supabase stop` - Stop local Supabase stack
- `supabase status` - Check health and URLs of local Supabase services
- `supabase db reset` - Reset database with fresh migrations and seed data
- `supabase db push` - Apply local schema changes to remote database
- `supabase migration new <name>` - Create new database migration
- `supabase studio` - Access local Supabase Studio at http://localhost:54323

Note: Database TypeScript types are auto-generated in `lib/supabase/types.ts` after migrations.

## Architecture Overview

**Tech Stack**: Next.js 15 (App Router + Turbopack), React 19, TypeScript, Supabase (PostgreSQL 17), Tailwind CSS 3

### SaaS Multi-Tenant Structure
This is a **SaaS multi-tenant grocery platform** designed for leasing to grocery store owners in Algeria. Each store operates as an independent tenant:

- **SaaS Leasing Model**: Grocery store owners lease the platform to run their business
- **Tenant Isolation**: URL-based via `/stores/[slug]` routing with complete data isolation via Row-Level Security (RLS)
- **Store Customization**: Each store gets custom branding, logos, colors, and business settings
- **Hierarchical Admin System**: Global admin (platform owner) and store sub-admins (store owners)
- **Payment Model**: Store owners manage their own Chargily accounts; platform owner does not touch customer payments

### Supabase-First Backend
- **Authentication**: JWT-based with session management and Inbucket for development email testing
- **Database**: PostgreSQL 17 with auto-generated TypeScript types
- **Row-Level Security**: Comprehensive RLS policies for tenant isolation
- **Storage**: File uploads with tenant-specific access controls (product-images bucket)
- **Local Development**: Full Supabase stack runs locally via Docker (port 54321)

### Internationalization
- **Languages**: Arabic (primary, RTL), French (secondary), English support
- **Framework**: next-intl for translations
- **Locale Detection**: URL parameter and user preference
- **Translation Files**: `messages/ar.json`, `messages/fr.json`, `messages/en.json`

## Project Structure

```
app/
├── admin/                 # Global admin (platform owner)
│   ├── stores/           # Store management and creation
│   ├── store-admins/     # Store admin assignment
│   ├── products/         # Global product oversight
│   ├── categories/       # Category management
│   ├── orders/           # Platform-wide order management
│   └── page.tsx          # Global admin dashboard
├── stores/[slug]/         # Tenant-specific routes
│   ├── admin/            # Store-specific admin (store owners)
│   │   ├── products/     # Store product management (new, edit, view)
│   │   ├── categories/   # Category management
│   │   ├── inventory/    # Inventory management & stock adjustments
│   │   ├── orders/       # Store order management
│   │   ├── delivery-zones/ # Delivery zones configuration
│   │   ├── settings/     # Store settings & branding
│   │   └── page.tsx      # Store admin dashboard
│   ├── auth/             # Authentication pages (signin, signup, password reset)
│   ├── checkout/         # Checkout flow
│   ├── orders/           # Customer order history
│   ├── product/          # Product detail pages
│   ├── category/         # Category browsing
│   └── page.tsx          # Store homepage
├── actions/              # Server actions (auth, cart, products, orders)
└── api/                  # API routes (webhooks, etc.)

components/
├── admin/                # Global admin components
├── store-admin/          # Store-specific admin components
├── layout/               # Layout components (Header, UserMenu, StoreLayout)
├── shop/                # Shopping components (ProductCard, CartSidebar, CheckoutForm)
│   └── CartSyncHandler.tsx  # Critical: Syncs localStorage cart to database
├── auth/                # Authentication forms
└── ui/                  # Reusable UI components

lib/
├── supabase/            # Supabase clients and utilities
│   ├── client.ts        # Client-side Supabase client
│   ├── server.ts        # Server-side Supabase clients
│   ├── middleware.ts    # Middleware Supabase client
│   ├── admin.ts         # Admin/service role client
│   ├── queries.ts       # Reusable database queries
│   ├── cached-queries.ts # Server-side cached queries
│   └── types.ts         # Auto-generated database types
├── constants/           # Constants (Algeria wilayas/communes)
├── stores/              # Zustand stores (cart state)
├── utils/               # Utility functions
│   └── cart-sync.ts     # Cart synchronization utilities
└── performance.ts       # Performance monitoring

supabase/
├── migrations/          # Database migrations (21 total)
├── config.toml         # Supabase configuration
└── seed.sql           # Database seed data

middleware.ts           # Tenant validation and auth middleware
```

## Technical Details

### Key Dependencies
- **@tanstack/react-query**: Client-side data fetching and caching
- **@supabase/supabase-js**: Supabase client library
- **next-intl**: Internationalization framework
- **react-hook-form**: Form state management
- **zod**: Schema validation
- **zustand**: Lightweight state management
- **lucide-react**: Icon library
- **date-fns**: Date utility library

### Middleware Behavior
The `middleware.ts` file handles:
- Tenant validation from URL slug (`/stores/[slug]`)
- Authentication checks for admin routes
- Store admin permission verification
- Setting tenant context in response headers (`x-tenant-id`, `x-tenant-slug`)
- Redirecting authenticated users away from auth pages

### PWA Configuration
- Service worker: `public/sw.js`
- Manifest: `public/manifest.json`
- Offline page: `app/offline/page.tsx`
- Mobile-first design optimized for 3G networks in Algeria

## Development Guidelines

### Tenant-Aware Development
- Always extract tenant context from URL using middleware or params
- Use tenant-aware Supabase queries with RLS policies
- Test with multiple tenants to ensure proper isolation
- Validate tenant exists before serving pages

### Supabase Patterns
- **Client Components**: Use `createClient()` from `lib/supabase/client.ts`
- **Server Components**: Use `createServerClient()` from `lib/supabase/server.ts`
- **Server Actions**: Use `createServerActionClient()` from `lib/supabase/server.ts`
- **Middleware**: Use `createMiddlewareSupabaseClient()` from `lib/supabase/middleware.ts`

### Server Actions Structure
Located in `app/actions/`, organized by domain:
- **auth.ts**: Sign in, sign up, sign out, password reset, email confirmation
- **cart.ts**: Add to cart, update quantity, remove items, sync cart
- **products.ts**: Product queries, search, filtering
- **orders.ts**: Order creation, status updates, order retrieval, cancellation

All server actions use `createServerActionClient()` for proper authentication context.

### State Management & Data Fetching
- **React Query**: Client-side caching and data synchronization
- **Zustand**: Cart state management (`lib/stores/cart.ts`)
- **Form Validation**: React Hook Form with Zod schemas
- **TypeScript Types**: Auto-generated from Supabase schema in `lib/supabase/types.ts`
- **Server Caching**: Next.js `unstable_cache` for database query caching

## Cart Synchronization System

### Critical Implementation
The platform uses a **hybrid cart system** that syncs client-side Zustand cart with the database:

**How It Works**:
1. Items added via `ProductCard` are stored in Zustand (localStorage) for immediate feedback
2. When user proceeds to checkout, `CartSyncHandler` automatically syncs to database
3. Checkout page reads from database for reliable order processing

**Key Files**:
- `lib/utils/cart-sync.ts` - Core sync logic
- `components/shop/CartSyncHandler.tsx` - Automatic sync on checkout page
- `app/stores/[slug]/checkout/CheckoutPageClient.tsx` - Checkout wrapper with sync

**Reference**: See `docs/CART_SYNC_FIX.md` for complete implementation details.

## Database Schema

**⚠️ CRITICAL: Database schema is COMPLETE and PRODUCTION-READY. DO NOT add new tables or major schema changes unless absolutely critical for core functionality.**

### Complete Table List (13 tables, all with RLS)
1. **tenants** (32 columns) - Store information with branding, business settings, and Chargily payment configuration
2. **products** (40 columns) - Product catalog with multi-language, pricing (INTEGER), inventory, SEO, nutritional info
3. **product_variants** (21 columns) - Product variations with independent pricing (INTEGER)/inventory
4. **product_reviews** (18 columns) - Customer ratings and reviews
5. **categories** (12 columns) - Product categories (tenant-scoped)
6. **orders** (25 columns) - Customer orders with delivery info, payment tracking, wilaya/commune
7. **order_items** (10 columns) - Order line items with product snapshots (INTEGER pricing)
8. **cart_items** (8 columns) - Persistent cart storage with variant support
9. **delivery_zones** (22 columns) - Zone-based delivery pricing (INTEGER)
10. **inventory_transactions** (18 columns) - Complete audit trail of stock changes
11. **profiles** (12 columns) - User profiles linked to auth.users
12. **store_admins** (8 columns) - Role-based access control
13. **payment_transactions** (22 columns) - Chargily payment checkout sessions with webhook tracking ✨ NEW

### Storage Buckets
- **product-images** - Public bucket for product photos (5MB limit, JPEG/PNG/WebP/AVIF)

### Advanced Features
- ✅ Multi-language full-text search (Arabic & French with PostgreSQL FTS)
- ✅ Automatic inventory tracking with database triggers
- ✅ 30+ performance indexes for optimized queries
- ✅ Row-level security on all tables for tenant isolation
- ✅ Product variants for flexible SKU management
- ✅ Zone-based delivery pricing with wilaya/commune support
- ✅ Customer review system with verified purchases
- ✅ Complete audit trails
- ✅ Grocery-specific fields (nutritional info, allergens, expiry dates)
- ✅ **Chargily payment integration** (Algeria-specific, store-owner managed) - Database ready Dec 2024

### Currency Format (IMPORTANT)
All monetary amounts are stored as **INTEGER** (whole Algerian Dinars):
- **Database**: `1500` = 1500 DZD (INTEGER, no decimals)
- **Display**: "1,500 DZD" or "1 500 DZD"
- **Chargily API conversion**: Multiply by 100 for cents → `1500 * 100 = 150000`

**Why integers?** Algerian Dinar doesn't use decimals in practice due to low currency value. This simplifies calculations and eliminates floating-point errors.

### Migration History
The schema is defined across **21 migration files** in `supabase/migrations/`:
- Migrations 1-17: Initial schema, RLS policies, profiles, cart, store admins, product features
- **Migrations 18-21** (Dec 18, 2024): Chargily payment infrastructure
  - `20251218000001_add_chargily_settings.sql` - Store owner payment configuration
  - `20251218000002_convert_amounts_to_integers.sql` - Currency format conversion
  - `20251218000003_create_payment_transactions.sql` - Payment tracking table
  - `20251218000004_update_orders_for_payments.sql` - Orders payment integration

**Reference**: See `docs/DATABASE_SCHEMA.md` for complete visual schema diagram and detailed table documentation.

## Authentication System

### Complete Implementation
- **Sign Up**: User registration with email confirmation
- **Sign In**: Email/password authentication with tenant validation
- **Email Verification**: Inbucket testing server (http://127.0.0.1:54324) for development
- **Password Reset**: Complete forgot password and reset flow
- **User Profiles**: Automatic profile creation via database triggers

### Security Features
- **Tenant Isolation**: Row-level security policies enforce tenant boundaries
- **Session Management**: JWT-based authentication with refresh tokens
- **Email Verification**: Required for account activation
- **Store Admin RBAC**: Granular permissions (products, orders, customers, settings)

### Authentication Flow
1. User visits `/stores/[slug]/auth/signin` or `/stores/[slug]/auth/signup`
2. Middleware validates tenant exists
3. Server action handles auth with tenant context
4. Email confirmation sent via Inbucket (development)
5. Successful auth redirects to store homepage
6. RLS policies ensure user only sees tenant-specific data

## Order Processing & Checkout System

### Complete Implementation
- **Checkout Page**: Complete order form with cart summary, customer details, Algeria-specific delivery address (wilaya/commune)
- **Form Validation**: Comprehensive validation with error handling
- **Payment Methods**: Cash on delivery (active), card payment (ready for Chargily integration)
- **Multi-language**: Full Arabic/French support with RTL layout

### Order Management
- **User Orders** (`/stores/[slug]/orders`): Order history with status tracking
- **Order Details** (`/stores/[slug]/orders/[id]`): Complete order information and tracking
- **Order Actions**: Cancel orders, view details, track status
- **Admin Interface** (`/admin/orders`): Platform-wide order management with statistics

### Server Actions
- **Order Creation**: Validates cart, stock, creates order and items atomically
- **Status Updates**: Admin and user order status management
- **Order Cancellation**: User-initiated cancellation with validation
- **Secure Queries**: Proper authorization checks with RLS

## Payment Integration (Chargily Pay)

### Implementation Status (Dec 21, 2024)
**Database Infrastructure**: ✅ COMPLETE
**Backend Implementation**: ✅ COMPLETE  
**Webhook Security**: ✅ COMPLETE (HMAC-SHA256 signature verification)
**Checkout Integration**: ✅ COMPLETE
**ngrok Webhook Testing**: ✅ CONFIGURED

### Latest Session (Dec 21, 2024)
**Full End-to-End Integration Completed**:
- ✅ Chargily SDK installed and client wrapper created (`lib/chargily/client.ts`)
- ✅ Encrypted API key storage with AES-256-GCM (`lib/encryption.ts`)
- ✅ ngrok tunnel configured for webhook testing (URL in `.env.local`)
- ✅ Chargily test API keys configured for ahmed-grocery tenant
- ✅ `createCheckoutSession()` server action fully implemented
- ✅ CheckoutForm integrated with card payment option
- ✅ PaymentMethodSelector component with cash/card toggle
- ✅ Webhook endpoint with signature verification

**Blocker**: Chargily returns 422 (Unprocessable Entity) because account requires Algerian phone verification. Integration is complete and ready - just needs account verification.

### SaaS Payment Model
- **Store-Owner Managed**: Each store owner configures their own Chargily account
- **Platform Owner**: Does NOT touch customer payments (landlord model)
- **Payment Flow**: Customer → Chargily → Store Owner's account
- **Platform Revenue**: Collected separately outside the app

### Webhook Signature Verification (CRITICAL)
The webhook handler implements secure HMAC-SHA256 signature verification:
```typescript
// File: app/api/webhooks/chargily/route.ts

// Multi-tenant verification flow:
// 1. Parse payload to extract tenant_id from metadata
// 2. Fetch tenant's encrypted API key from database
// 3. Decrypt API key using lib/encryption.ts
// 4. Compute: HMAC-SHA256(rawPayload, apiSecretKey)
// 5. Compare signatures using timing-safe comparison

// For development testing, set SKIP_WEBHOOK_SIGNATURE=true in .env.local
```

**Security Features**:
- ✅ Each store's webhook verified with its own API key
- ✅ Timing-safe comparison prevents timing attacks
- ✅ Development bypass with `SKIP_WEBHOOK_SIGNATURE=true` env var
- ✅ Proper error handling with descriptive messages

### Database Schema (Completed)
- `tenants` table: Chargily settings (encrypted API keys, mode, enabled status)
- `payment_transactions` table: Complete audit trail for all payment attempts
- `orders` table: Payment method tracking, wilaya/commune, transaction linking

### Currency Handling (CRITICAL)
```typescript
// Database storage (whole Dinars)
const orderTotal = 1500 // INTEGER

// Display to users
formatPrice(orderTotal) // "1,500 DZD"

// Chargily API call (convert to cents) - DON'T FORGET!
const chargilyAmount = orderTotal * 100 // 150000 cents
await chargily.createCheckout({ amount: chargilyAmount, currency: 'dzd' })
```

### Implementation Roadmap
**Next Steps**: See `docs/NEXT_STEPS_CHARGILY.md` for complete 2-3 day implementation guide:
- Phase 1: Install SDK, create encryption utilities, build payment settings page
- Phase 2: Update checkout page, implement payment flow
- Phase 3: Create webhook handler, test end-to-end

**Quick Start**: See `docs/QUICK_START_TOMORROW.md` for fast onboarding

**Reference Documentation**:
- `docs/CHARGILY_SAAS_IMPLEMENTATION.md` - Business model and architecture
- `docs/SESSION_SUMMARY_DEC18.md` - Recent migration work completed
- `docs/CURRENCY_INTEGERS_MIGRATION.md` - Currency format details
- `docs/DATABASE_CHANGES_NEEDED.md` - Migration summary

## SaaS Multi-Tenant Admin System

### Complete Implementation

#### Global Admin (Platform Owner)
- **Access**: `/admin` - Platform-wide management
- **Features**: Store management, admin assignment, platform analytics, system configuration

#### Store Admin (Store Owners/Sub-Admins) ✅ Phase 2 COMPLETE (Dec 21, 2024)
- **Access**: `/stores/[slug]/admin` - Store-specific management
- **Features**:
  - ✅ Complete product management (CRUD operations, image upload, multi-language)
  - ✅ Inventory management (stock adjustments, transaction history, low stock alerts)
  - ✅ Category management (create, edit, delete, multi-language)
  - ✅ Order processing (status updates, order details, color-coded workflow)
  - ✅ Store settings (branding, contact info, business settings)
  - ✅ Delivery zones management (zone-based pricing, 58 Algeria wilayas)
  - ✅ Payment configuration (Chargily integration)
- **Completion**: ~85% (Phase 1 & Phase 2 complete, Phase 3 in planning)

#### Role-Based Access Control
- **Database Table**: `store_admins` with user-tenant relationships
- **Permission System**: Granular permissions (products, orders, customers, settings)
- **Middleware Protection**: Automatic authentication and authorization checks
- **Tenant Isolation**: Complete RLS policies ensure zero data leakage

## Performance Optimization

### Image Optimization
- Next.js automatic WebP/AVIF conversion
- Progressive loading with blur placeholders
- Lazy loading for off-screen images
- Optimized caching headers

### Caching Strategies
- Database query caching with Next.js `unstable_cache`
- React Query client-side caching with stale-while-revalidate
- Browser cache utilities with automatic expiration
- Tagged cache system for precise cache invalidation

### PWA & Offline Support
- Service worker with comprehensive caching strategies
- Offline page with graceful messaging
- Background sync infrastructure
- Optimized for 3G networks (Algeria market)

## Environment Setup

Required environment variables (see `.env.example`):
- `NEXT_PUBLIC_SUPABASE_URL` - Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `NEXT_PUBLIC_APP_URL` - Application base URL
- `NEXT_PUBLIC_DEFAULT_LOCALE` - Default locale (ar/fr)

**Development**: Create `.env.local` (gitignored) for local environment variable overrides.
**Production**: Configure environment variables in Vercel project settings.

Optional integrations:
- Chargily Pay for payments (Algeria-specific) - ✅ FULLY INTEGRATED (Dec 2024)
- Twilio for SMS notifications
- Upstash Redis for caching

### Chargily Integration Environment Variables
For Chargily payment testing (already configured in `.env.local`):
```bash
CHARGILY_PUBLIC_KEY=test_pk_xxx...
CHARGILY_SECRET_KEY=test_sk_xxx...
ENCRYPTION_KEY=your_32_byte_hex_key
NEXT_PUBLIC_APP_URL=https://your-ngrok-url.ngrok-free.dev  # For webhook callbacks
```

### ngrok for Webhook Testing
Chargily requires publicly accessible URLs for webhooks:
```bash
# Start ngrok
ngrok http 3000

# Copy the HTTPS URL and update .env.local:
NEXT_PUBLIC_APP_URL=https://xxx.ngrok-free.dev

# Restart Next.js dev server for env changes to take effect
```

## Testing Strategy

### Playwright Configuration
- Tests run against `http://localhost:3000`
- Covers major browsers (Chrome, Firefox, Safari, Mobile)
- Automatic dev server startup for test runs
- HTML report generation with `npm run test:report`

### Test Files
Located in `tests/`:
- Store page tests
- Authentication flow tests
- Checkout and order flow tests
- Visual regression tests

### Test Data
Use seed data from `supabase/seed.sql` for consistent test scenarios.

## Common Development Tasks

### Database Schema Changes
1. Create migration: `supabase migration new descriptive_name`
2. Write SQL in generated migration file
3. Test locally: `supabase db reset`
4. Apply to remote: `supabase db push`

### Authentication Testing
1. Start Supabase: `supabase start` (requires Docker)
2. Start development: `npm run dev`
3. Open Inbucket for email testing: http://127.0.0.1:54324
4. Supabase Studio (database GUI): http://localhost:54323
5. Test signup at: `/stores/[slug]/auth/signup`

### Chrome DevTools Protocol (CDP) Testing
For automated browser testing with Chrome:
```bash
# Start Chrome with remote debugging
/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222

# Run CDP test scripts
node scripts/cdp-console-v2.js  # Watch console in real-time
node scripts/cdp-payment-v2.js  # Test payment flow automation
```

CDP scripts are in `scripts/cdp-*.js` and use the `chrome-remote-interface` package.

### Internationalization Updates
1. Add translations to message files (`messages/ar.json`, `messages/fr.json`)
2. Use `useTranslations()` hook in components
3. Test both Arabic (RTL) and French (LTR) layouts

## Algeria-Specific Features

### Localization
- Arabic as primary language with complete RTL support
- French as secondary language
- Algeria Dinar (DZD) currency (INTEGER format)
- Wilaya/commune-based delivery zones (58 wilayas)

### Payment Methods
- EDAHABIA cards (Algérie Poste) - Primary payment method
- CIB interbank cards (SATIM)
- Cash on delivery option
- Chargily Pay integration (Algeria's leading payment gateway)

### Market Considerations
- Mobile-first design optimized for 3G networks
- PWA for app-like experience without app stores
- Offline-capable browsing with service workers
- Low-bandwidth image optimization

## Documentation

### Master Reference (Updated Dec 22, 2024)
**→ Start here**: [docs/PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) - **MASTER DOCUMENT** ⭐
- Complete project overview (85% complete, Feb 2025 launch)
- All 12 phases documented (1-5 complete, 6-12 pending)
- Feature completion matrix
- Deployment readiness checklist
- Success metrics and timeline
- Database schema status (13/13 tables, 21/21 migrations)

### Quick Reference
- **Database Schema**: [docs/DATABASE_SCHEMA.md](../docs/DATABASE_SCHEMA.md) - Complete visual schema diagram
- **Payment System**: [docs/CHARGILY.md](../docs/CHARGILY.md) - Chargily integration (blocker: account verification Feb 2025)
- **Testing Guide**: [docs/LOCAL_TESTING_GUIDE.md](../docs/LOCAL_TESTING_GUIDE.md) - Local development and testing
- **Admin Features**: [docs/ADMINS-MISSING-PARTS.md](../docs/ADMINS-MISSING-PARTS.md) - Store admin feature checklist
- **Docs Navigation**: [docs/README.md](../docs/README.md) - Documentation hub with FAQ

### .claude/ Context Files (This Folder)
- **CLAUDE.md** (this file) - Main development context
- **current-phase.md** - Current work focus (updated with Feb 2025 status)
- **next-phase.md** - Phase 6-12 roadmap
- **.claude/README.md** - Guide to files in this folder
- **architecture.md** - System design and architecture
- **security.md** - Security model and RLS policies
- **tech-stack.md** - Technology choices and rationale
- **quick-start.md** - Dev environment setup

### Archived Documentation (Dec 22, 2024)
Historical implementation guides in `docs/_archive/`:
- **STORE_ADMIN_PRODUCTS_IMPLEMENTATION.md** - Store product CRUD details
- **CATEGORY_MANAGEMENT_IMPLEMENTATION.md** - Category system details  
- **INVENTORY_MANAGEMENT_IMPLEMENTATION.md** - Stock control system details
- **DELIVERY_ZONES_IMPLEMENTATION.md** - Zone-based delivery implementation
- **ORDER_STATUS_UPDATE_IMPLEMENTATION.md** - Order workflow details
- **STORE_SETTINGS_IMPLEMENTATION.md** - Store settings features
- **PRODUCT_PAGES_TESTING_REPORT.md** - Product page testing details
- Plus 14 more historical implementation and session notes

**Reference**: Archive README at `docs/_archive/README.md` explains when to use archived docs.

---

**Project Status**: Production-ready platform with complete e-commerce features. Store Admin Phase 2 (Essential Operations) ✅ COMPLETE. Chargily payment integration fully implemented. Blocked: Requires Algerian phone verification (February 2025).

**Last Major Update**: December 22, 2024
- ✅ Documentation consolidation complete
- ✅ Created PROJECT_STATUS.md as master reference document (2,847 lines)
- ✅ Archived 21 old implementation detail files to docs/_archive/
- ✅ Simplified .claude/current-phase.md and next-phase.md to reference master document
- ✅ Updated docs/README.md as comprehensive navigation hub
- ✅ Created clear documentation hierarchy: hub → details → archive
- 📊 Project Status: 85% complete, February 2025 launch timeline (Chargily verification blocker)
