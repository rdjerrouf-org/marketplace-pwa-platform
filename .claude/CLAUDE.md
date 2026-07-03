# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Important**: Always add comments to any provided code.

## Commands

### Development
```bash
npm run dev          # Next.js 15 + Turbopack dev server
npm run build        # Production build (Turbopack)
npm run lint         # ESLint
```

Both `npm` and `pnpm` lock files exist — use one consistently per session.

### Testing (Playwright E2E)
```bash
npm test                                              # Run all tests
npm run test:headed                                   # Show browser UI
npm run test:ui                                       # Playwright UI mode
npx playwright test tests/specific-test.spec.ts      # Single file
npm run test:report                                   # Open HTML report
```

### Database (Supabase — requires Docker)
```bash
supabase start                      # Start local stack (port 54321)
supabase stop
supabase status                     # Health check + local URLs
supabase db reset                   # Reset with migrations + seed
supabase db push                    # Apply migrations to remote
supabase migration new <name>       # Create new migration file
# NOTE: this project uses custom ports (5452x) so it coexists with other local
# Supabase stacks — see supabase/config.toml. Run `supabase status` for live URLs.
# Local API: http://127.0.0.1:54521 | Studio: http://127.0.0.1:54523
# Local email (Mailpit): http://127.0.0.1:54524
```

TypeScript types auto-generated at `lib/supabase/types.ts` after migrations.

### Chargily Webhook Testing
```bash
ngrok http 3000                     # Expose local server
# Set NEXT_PUBLIC_APP_URL=https://xxx.ngrok-free.dev in .env.local
# Set SKIP_WEBHOOK_SIGNATURE=true in .env.local for local webhook tests
```

## Architecture

**Stack**: Next.js 15 (App Router + Turbopack), React 19, TypeScript, Supabase (PostgreSQL 17), Tailwind CSS 3, next-intl, React Query, Zustand, Zod + react-hook-form

### SaaS Multi-Tenant Model
Store owners in Algeria lease this platform. Each store is a **tenant** isolated by URL slug (`/stores/[slug]`). Key aspects:
- Tenant isolation via Supabase RLS — every table is tenant-scoped
- **Global admin** (`/admin`): platform owner managing all stores, store creation, platform analytics, financial reporting
- **Store admin** (`/stores/[slug]/admin`): per-store management (products, inventory, orders, categories, delivery zones, settings, customers, promotions, staff, analytics)
- **Store owners manage their own Chargily accounts** — the platform never touches customer payments

### Routing
```
app/
├── admin/                      # Global admin (platform owner)
├── stores/[slug]/              # Tenant routes
│   ├── admin/                  # Store admin (products, orders, inventory, etc.)
│   ├── auth/                   # Sign in / sign up / password reset
│   ├── checkout/               # Checkout flow
│   ├── orders/                 # Customer order history
│   ├── product/[id]/           # Product detail
│   ├── category/[id]/          # Category browsing
│   └── search/                 # Search results
├── actions/                    # All server actions (auth, cart, orders, products, payments…)
└── api/webhooks/chargily/      # Payment webhook endpoint
```

### Middleware (`middleware.ts`)
Runs on every `/stores/:path*` and `/admin/:path*` request:
1. Validates tenant slug exists and is active; redirects to `/` if not
2. Sets `x-tenant-id` / `x-tenant-slug` response headers for Server Components
3. Redirects authenticated users away from `/auth/` pages
4. Enforces `store_admins` table membership for store admin routes; sets `x-store-admin-role` and `x-store-admin-permissions` headers
5. Guards **global** `/admin/*` routes: only signed-in users whose email is in `ADMIN_EMAILS` may enter (platform owner). Tenant `INSERT` is service-role-only per RLS, so store creation uses the service-role client (`lib/supabase/admin.ts`).

### Supabase Client Usage (important — use the right client)
| Context | Import |
|---|---|
| Client Components | `createClient()` from `lib/supabase/client.ts` |
| Server Components | `createServerClient()` from `lib/supabase/server.ts` |
| Server Actions | `createServerActionClient()` from `lib/supabase/server.ts` |
| Middleware | `createMiddlewareSupabaseClient()` from `lib/supabase/middleware.ts` |
| Service-role ops | `lib/supabase/admin.ts` |

### Cart System (hybrid — localStorage + DB)
1. `ProductCard` adds items to Zustand store (persisted to localStorage) for instant feedback
2. On checkout page, `components/shop/CartSyncHandler.tsx` automatically syncs Zustand → DB
3. Checkout reads from DB for reliable order creation

Key files: `lib/utils/cart-sync.ts`, `components/shop/CartSyncHandler.tsx`, `app/stores/[slug]/checkout/CheckoutPageClient.tsx`

## Database Schema

**29 migration files** in `supabase/migrations/`. Schema is stable — avoid new tables unless essential.

**Core tables** (all have RLS):
- `tenants` — store info, branding, Chargily payment config (encrypted keys)
- `products` — multi-language catalog, INTEGER pricing, inventory, nutritional fields
- `product_variants` — SKU variations with independent pricing/stock
- `categories` — tenant-scoped, multi-language
- `orders` + `order_items` — orders with wilaya/commune delivery, payment tracking
- `cart_items` — persistent cart with variant support
- `delivery_zones` — zone-based pricing for 58 Algeria wilayas
- `inventory_transactions` — audit trail for all stock changes
- `profiles` — linked to `auth.users` via trigger
- `store_admins` — RBAC: role + granular permissions per tenant
- `payment_transactions` — Chargily checkout sessions + webhook audit trail
- `product_reviews` — verified purchase reviews
- `promotions` — discount/promo codes

**Storage**: `product-images` bucket (public, 5MB, JPEG/PNG/WebP/AVIF)

### Currency (CRITICAL)
All monetary values are **INTEGER whole Algerian Dinars** — no decimals.
```typescript
// DB stores: 1500 (= 1500 DZD)
// Display: formatPrice(1500) → "1,500 DZD"
// Chargily API requires cents: 1500 * 100 = 150000
```

## Payment Integration (Chargily Pay)

End-to-end implementation is complete. Blocker: store owner needs Algerian phone verification on their Chargily account.

- Client wrapper: `lib/chargily/client.ts`
- API key encryption (AES-256-GCM): `lib/encryption.ts`
- Webhook handler: `app/api/webhooks/chargily/route.ts`
  - Verifies HMAC-SHA256 signature per-tenant using each store's own encrypted API key
  - Uses timing-safe comparison; bypass with `SKIP_WEBHOOK_SIGNATURE=true` in dev
- Server action: `createCheckoutSession()` in `app/actions/payments.ts`

## Internationalization

- **Arabic** (primary, RTL), **French** (secondary), **English** — `messages/{ar,fr,en}.json`
- Locale passed as URL query param (`?locale=ar`) and via user preference
- Use `useTranslations()` from `next-intl` in components; configured in `i18n.ts`
- Always test both RTL (Arabic) and LTR (French) layouts for UI changes

## Environment Variables

Required in `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL
NEXT_PUBLIC_DEFAULT_LOCALE     # ar or fr
ADMIN_EMAILS                   # comma-separated platform-owner emails allowed into /admin
CHARGILY_PUBLIC_KEY
CHARGILY_SECRET_KEY
ENCRYPTION_KEY                  # 32-byte hex
```

## Build Notes

`next.config.ts` sets `typescript.ignoreBuildErrors: true` — TypeScript errors won't fail production builds. Fix type errors but don't rely on build failures to catch them.

## Documentation

Docs are deliberately minimal (consolidated 2026-07-03):
- `TODO.md` — open work / roadmap (the single source of truth for what's left)
- `ReqSpec.md` — requirements specification
- `CHANGELOG.md` — change history
- `docs/DATABASE_SCHEMA.md` — full schema reference
- `docs/CHARGILY.md` — payment integration details
- `DOCKER.md` — Docker / deployment
