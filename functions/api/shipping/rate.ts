// functions/api/shipping/rate.ts
// GET /api/shipping/rate?pincode=<6digits>&weight=<kg>&subtotal=<rupees>
//
// Returns only the customer-facing shipping fee for a destination + cart weight.
// Rule: Delhivery rate + ₹10 → round up to ₹5 → min ₹49
// NOTE: The carrier's raw charge is server-only and must never be exposed here.

import { getDelhiveryRate } from "../../../lib/delhivery";

type CachedRatePayload = {
  fee: number;
  rawCharge: number;
};

type KvCache = {
  get: (key: string, type: "json") => Promise<unknown>;
  put: (
    key: string,
    value: string,
    options: { expirationTtl: number },
  ) => Promise<void>;
};

type ShippingRateContext = {
  request: Request;
  env: {
    DELHIVERY_API_TOKEN?: string;
    DELHIVERY_CLIENT_NAME?: string;
    NEXT_CACHE_WORKERS_KV?: KvCache;
  };
};

// Simple in-process cache (survives across requests in the same Worker instance)
const rateCache = new Map<string, { fee: number; rawCharge: number; ts: number }>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

function publicRateResponse(fee: number, cached: boolean) {
  return Response.json({ ok: true, fee, isFree: false, cached });
}

function isCachedRatePayload(value: unknown): value is CachedRatePayload {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CachedRatePayload>;
  return (
    typeof candidate.fee === "number" &&
    Number.isFinite(candidate.fee) &&
    typeof candidate.rawCharge === "number" &&
    Number.isFinite(candidate.rawCharge)
  );
}

export const onRequestGet = async (context: ShippingRateContext) => {
  const { request, env } = context;

  const { searchParams } = new URL(request.url);
  const pincode  = (searchParams.get("pincode") ?? "").trim();
  const weightKg = parseFloat(searchParams.get("weight") ?? "0.5");

  // Validate pincode
  if (!/^\d{6}$/.test(pincode)) {
    return Response.json({ error: "Enter a valid 6-digit pincode." }, { status: 400 });
  }

  // Bucket weight to 50g increments to improve cache hit rate without over-quoting
  const bucketedWeight = Math.ceil(weightKg * 20) / 20;
  const cacheKey = `${pincode}:${bucketedWeight}`;

  // In-process cache
  const cached = rateCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return publicRateResponse(cached.fee, true);
  }

  // Cloudflare KV cache (if bound)
  if (env.NEXT_CACHE_WORKERS_KV) {
    try {
      const kvCached = await env.NEXT_CACHE_WORKERS_KV.get(
        `sr3:${cacheKey}`,
        "json",
      );
      if (isCachedRatePayload(kvCached)) {
        rateCache.set(cacheKey, { ...kvCached, ts: Date.now() });
        return publicRateResponse(Number(kvCached.fee), true);
      }
    } catch { /* ignore KV errors */ }
  }

  // Live Delhivery API call
  const result = await getDelhiveryRate(
    { weightKg: bucketedWeight, destinationPin: pincode },
    {
      DELHIVERY_API_TOKEN: env.DELHIVERY_API_TOKEN,
      DELHIVERY_CLIENT_NAME: env.DELHIVERY_CLIENT_NAME,
    },
  );

  if (!result.ok) {
    // Graceful fallback — don't block checkout
    return Response.json({
      ok: false,
      fee: result.fee,
      isFree: false,
      error: result.error ?? "Could not calculate shipping.",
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

  return publicRateResponse(payload.fee, false);
};
