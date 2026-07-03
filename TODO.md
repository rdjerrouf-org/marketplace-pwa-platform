# TODO / Roadmap

The single source of truth for open work. Code + `CLAUDE.md` describe *what exists*;
this file tracks *what's left*. History lives in `CHANGELOG.md`; requirements in `ReqSpec.md`.

## 🚧 Blocked / external
- **Chargily payments** — implementation is complete end-to-end; blocked on the store
  owner's Algerian phone verification of their Chargily account. Nothing to code.

## 🚀 Before / at launch
- **Enable Leaked Password Protection** in the Supabase dashboard (Auth → Policies) —
  clears the last security-advisor warning.
- **Create the real platform-owner account** in cloud with a strong password (not a
  hardcoded one), plus the first real store — do this through the app at onboarding.
- **Free → Pro** upgrade of the cloud project when going live (one click, same project).

## 🖼️ Images (pipeline ported from marketdz; finish wiring)
- **Storefront grid uses emojis, not photos** — switch `ProductCard` to `ResponsiveImage`
  and surface product images/variants on listing cards.
- **HTTP cache-control on data reads** (`public, max-age=30, s-maxage=60,
  stale-while-revalidate=120`) — the remaining egress lever.
- **Variant images** + **edit-variants** in the store admin (variants are create-only today).

## 🧱 Data / schema
- **Reproducible seed** — put the sample stores, store-admins, test users, and a sample
  variant product into `seed.sql` so `supabase db reset` recreates them.
- **Drop vestigial `profiles.is_admin` / `is_global_admin` columns** — auth is unified on
  `store_admins` (per-tenant) + `ADMIN_EMAILS` (global); these columns are unused.
- **Trim remaining redundant `products` indexes** (duplicates already dropped; several
  overlapping search/SKU/barcode indexes remain — see performance advisor).

## ✅ Tests
- **Brittle assertions** — e.g. login specs expect the logout link visible without opening
  the user-menu dropdown; update selectors to current UI.
- **Reproducible test users** — seed the login-spec users so the suite runs green from a
  fresh DB (currently created ad-hoc).
- `webhook-email-notification` needs webhook config + payment data (tied to Chargily).

## 🧹 Low priority
- `multiple_permissive_policies` advisor warnings — by-design from clean per-action RLS
  split; consolidate only if a hot table shows up.
- `unindexed_foreign_keys` (INFO) — add covering indexes only where a join proves hot.
