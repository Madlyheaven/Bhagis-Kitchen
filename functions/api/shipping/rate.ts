// functions/api/shipping/rate.ts
// GET /api/shipping/rate?pincode=<6digits>&weight=<kg>&subtotal=<rupees>
//
// Returns the shipping fee for a given destination pincode + cart weight.
// Rule: Delhivery rate + ₹15 → round up to ₹5 → min ₹49
// Free if subtotal ≥ ₹1499.

import { getDelhiveryRate, checkPincodeServiceability, FREE_SHIPPING_THRESHOLD } from "../../../lib/delhivery";

// Simple in-process cache (survives across requests in the same Worker instance)
const rateCache = new Map<string, { fee: number; rawCharge: number; ts: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

export const onRequestGet = async (context: any) => {
  const { request, env } = context;

  const { searchParams } = new URL(request.url);
  const pincode  = (searchParams.get("pincode") ?? "").trim();
  const weightKg = parseFloat(searchParams.get("weight") ?? "0.5");
  const subtotal = parseFloat(searchParams.get("subtotal") ?? "0");

  // Validate pincode
  if (!/^\d{6}$/.test(pincode)) {
    return Response.json({ error: "Enter a valid 6-digit pincode." }, { status: 400 });
  }

  // Free shipping threshold — skip API call
  if (subtotal >= FREE_SHIPPING_THRESHOLD) {
    return Response.json({ ok: true, fee: 0, isFree: true, rawCharge: 0, serviceable: true });
  }

  // ── Pincode serviceability check ─────────────────────────────────────────
  const serviceability = await checkPincodeServiceability(pincode, env);
  if (!serviceability.serviceable) {
    const msg = serviceability.embargo
      ? `Delivery to ${pincode} is temporarily unavailable. Please try again later.`
      : `Sorry, we don't deliver to pincode ${pincode} yet. Please try a nearby pincode.`;
    return Response.json({ ok: false, fee: 0, rawCharge: 0, isFree: false, serviceable: false, error: msg });
  }

  // Bucket weight to 50g increments to improve cache hit rate without over-quoting
  const bucketedWeight = Math.ceil(weightKg * 20) / 20;
  const cacheKey = `${pincode}:${bucketedWeight}`;

  // In-process cache
  const cached = rateCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return Response.json({ ok: true, fee: cached.fee, rawCharge: cached.rawCharge, isFree: false, cached: true });
  }

  // Cloudflare KV cache (if bound)
  if (env.NEXT_CACHE_WORKERS_KV) {
    try {
      const kvCached = await env.NEXT_CACHE_WORKERS_KV.get(`sr3:${cacheKey}`, "json") as any;
      if (kvCached) {
        rateCache.set(cacheKey, { ...kvCached, ts: Date.now() });
        return Response.json({ ok: true, ...kvCached, isFree: false, cached: true });
      }
    } catch { /* ignore KV errors */ }
  }

  // Live Delhivery API call
  const result = await getDelhiveryRate({ weightKg: bucketedWeight, destinationPin: pincode }, env);

  if (!result.ok) {
    // Graceful fallback — don't block checkout
    return Response.json({
      ok: false,
      fee: result.fee,
      rawCharge: 0,
      isFree: false,
      error: (result as any).error,
    });
  }

  const payload = { fee: result.fee, rawCharge: result.rawCharge };

  // Store in caches
  rateCache.set(cacheKey, { ...payload, ts: Date.now() });
  if (env.NEXT_CACHE_WORKERS_KV) {
    try {
      await env.NEXT_CACHE_WORKERS_KV.put(`sr3:${cacheKey}`, JSON.stringify(payload), { expirationTtl: 86400 });
    } catch { /* ignore */ }
  }

  return Response.json({ ok: true, ...payload, isFree: false, cached: false });
};
