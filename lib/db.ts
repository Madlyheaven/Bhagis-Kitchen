// ─── lib/db.ts ────────────────────────────────────────────────────────────────
// Dual-mode DB client:
//   • In Cloudflare Workers (production/preview): uses the D1 binding from env
//   • In local Next.js dev (`npm run dev`): uses better-sqlite3 on a local file
//
// Usage in API routes:
//   import { getDb } from "@/lib/db";
//   const db = getDb(request);  // pass the CF request that carries the D1 binding
//
// Or via the singleton for non-edge routes (won't work on edge runtime):
//   import { db } from "@/lib/db";
// ─────────────────────────────────────────────────────────────────────────────

import { drizzle as drizzleD1 } from "drizzle-orm/d1";
import * as schema from "../drizzle/schema";

type D1DatabaseBinding = Parameters<typeof drizzleD1>[0];

// ── Cloudflare D1 helper ──────────────────────────────────────────────────────
// Call this inside any API route that receives a Cloudflare request env
export function getDb(d1: D1DatabaseBinding) {
  return drizzleD1(d1, { schema });
}

// ── Type re-export so the rest of the codebase can type the db instance ───────
export type Db = ReturnType<typeof getDb>;

// ── Cloudflare env type augmentation ─────────────────────────────────────────
// This tells TypeScript about the D1 binding name we set in wrangler.json
export type CloudflareEnv = Env;
