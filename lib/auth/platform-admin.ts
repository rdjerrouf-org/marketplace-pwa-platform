/**
 * Platform (global) admin authorization — SINGLE SOURCE OF TRUTH.
 *
 * A user is a platform admin (the landlord who manages all stores) if their
 * email appears in the ADMIN_EMAILS environment variable — a comma-separated,
 * case-insensitive allow-list. This is used consistently by:
 *   - the /admin route guard in middleware.ts
 *   - the global admin pages (e.g. /admin/financials)
 *   - platform-level server actions (e.g. platform-financials)
 *
 * Per-tenant (store) authorization is separate and lives in the store_admins
 * table — do not confuse the two. This module is ONLY for the global landlord.
 */

/** Parse ADMIN_EMAILS into a normalized (trimmed, lowercased) list. */
export function getPlatformAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

/** True when the given email belongs to a platform (global) admin. */
export function isPlatformAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false
  return getPlatformAdminEmails().includes(email.toLowerCase())
}
