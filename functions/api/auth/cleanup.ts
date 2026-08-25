// functions/api/auth/cleanup.ts
// 180-day inactive customer cleanup — called by the Cloudflare Cron Trigger.
// Deletes customer accounts whose lastLoginAt (or createdAt if never logged in)
// is older than 180 days. Admin accounts are NEVER touched.
//
// Cascade behaviour (already defined in schema):
//   sessions       → onDelete: cascade  ✓
//   addresses      → onDelete: cascade  ✓
//   cart           → onDelete: cascade  ✓
//   wishlists      → onDelete: cascade  ✓
//   notifications  → onDelete: cascade  ✓
//   reviews        → onDelete: cascade  ✓
//   orders.userId  → onDelete: set null ✓  (revenue history preserved)

import { getDb } from "../../../lib/db";
import { users } from "../../../drizzle/schema";
import { eq, and, lt, or, isNull } from "drizzle-orm";

const INACTIVE_DAYS = 180;

export async function runCleanup(d1: any): Promise<{ deleted: number }> {
  const db = getDb(d1);

  const cutoff = Math.floor(Date.now() / 1000) - INACTIVE_DAYS * 24 * 60 * 60;

  // Delete customers who either:
  //   a) have logged in before but not in the last 180 days, OR
  //   b) were created 180+ days ago and have never logged in (lastLoginAt IS NULL)
  const result = await db
    .delete(users)
    .where(
      and(
        eq(users.role, "customer"),
        or(
          // Has logged in, but too long ago
          and(
            lt(users.lastLoginAt, cutoff)
          ),
          // Never logged in and account is old
          and(
            isNull(users.lastLoginAt),
            lt(users.createdAt, cutoff)
          )
        )
      )
    );

  const deleted = (result as any).rowsAffected ?? 0;
  console.log(`[cleanup] Deleted ${deleted} inactive customer(s) (>${INACTIVE_DAYS} days).`);
  return { deleted };
}
