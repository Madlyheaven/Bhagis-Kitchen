// ─── app/api/shipping/rate/route.ts ──────────────────────────────────────────
// GET /api/shipping/rate?pincode=<6digits>&weight=<kg>
//
// Returns the shipping fee for a given destination pincode + cart weight.
// Applies: Delhivery rate + ₹15 markup → round up to ₹5 → min ₹49
// Free shipping if subtotal ≥ ₹1499.
//
// Called live from the checkout page when the user types their pincode.
// Cached in Cloudflare KV for 24h per pincode+weight combo.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getDelhiveryRate, FREE_SHIPPING_THRESHOLD } from "@/lib/delhivery";

export const runtime = "nodejs";

// Simple in-memory cache for local dev (expires per process)
const memCache = new Map<string, { fee: number; rawCharge: number; ts: number }>();
const MEM_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pincode = (searchParams.get("pincode") ?? "").trim();
  const weightKg = parseFloat(searchParams.get("weight") ?? "0.5");
  const subtotal = parseFloat(searchParams.get("subtotal") ?? "0");

  // Validate pincode
  if (!/^\d{6}$/.test(pincode)) {
    return NextResponse.json({ error: "Enter a valid 6-digit pincode." }, { status: 400 });
  }

  // Free shipping threshold check (skip API call entirely)
  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    return NextResponse.json({ ok: true, fee: 0, isFree: true, rawCharge: 0 });
  }

  const cacheKey = `${pincode}:${Math.ceil(weightKg * 10) / 10}`; // round to 100g buckets

  // ── Memory cache (local dev + hot requests in Workers) ───────────────────
  const cached = memCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < MEM_CACHE_TTL_MS) {
    return NextResponse.json({ ok: true, fee: cached.fee, rawCharge: cached.rawCharge, isFree: false, cached: true });
  }

  // ── Cloudflare KV cache (production) ──────────────────────────────────────
  const cfEnv = (request as any).cf ?? (process.env as any);
  const kv = cfEnv.NEXT_CACHE_WORKERS_KV;
  if (kv) {
    try {
      const kvCached = await kv.get(`shipping_rate:${cacheKey}`, "json") as any;
      if (kvCached) {
        return NextResponse.json({ ok: true, ...kvCached, cached: true });
      }
    } catch {}
  }

  // ── Live Delhivery API call ───────────────────────────────────────────────
  const env: Record<string, string | undefined> = {
    DELHIVERY_API_TOKEN: process.env.DELHIVERY_API_TOKEN ?? cfEnv.DELHIVERY_API_TOKEN,
  };

  const result = await getDelhiveryRate({ weightKg, destinationPin: pincode }, env);

  if (!result.ok) {
    // Return a graceful fallback rather than blocking checkout
    return NextResponse.json({
      ok: false,
      fee: result.fee, // fallback fee
      rawCharge: 0,
      isFree: false,
      error: (result as any).error,
    });
  }

  const payload = { fee: result.fee, rawCharge: result.rawCharge };

  // Store in caches
  memCache.set(cacheKey, { ...payload, ts: Date.now() });
  if (kv) {
    try {
      await kv.put(`shipping_rate:${cacheKey}`, JSON.stringify(payload), {
        expirationTtl: 86400, // 24h
      });
    } catch {}
  }

  return NextResponse.json({ ok: true, ...payload, isFree: false, cached: false });
}
