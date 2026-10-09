// ─── GET /api/pincode/[code] ──────────────────────────────────────────────────
// Resolves a 6-digit Indian pincode to city, state, and Delhivery serviceability.
//
// Data sources (in priority order):
//   1. KV cache   — instant, 30-day TTL for Delhivery-confirmed data
//   2. Delhivery  — also returns serviceability + COD flags
//   3. India Post — fallback (no auth, city/state only, serviceability unknown)
//
// Never blocks checkout — all failures return 404 so the UI stays editable.
//
// NOTE: Delhivery field names below (delivery_codes / postal_code / district /
// state_code / is_oda / cod) are from their documented API. Run
// `wrangler tail` on a real pincode request and log `data` to confirm —
// adjust parseDelhiveryResponse() if field names differ.

const CACHE_TTL_CONFIRMED   = 60 * 60 * 24 * 30; // 30 days  (Delhivery-sourced)
const CACHE_TTL_UNCONFIRMED = 60 * 60 * 24 * 7;  //  7 days  (India Post fallback)
const FETCH_TIMEOUT_MS = 3000;

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { params, env } = context;
  const code: string = Array.isArray(params.code) ? params.code[0] : params.code;

  if (!code || !/^\d{6}$/.test(code)) {
    return json({ error: "Invalid pincode. Must be 6 digits." }, 400);
  }

  const kv = env.NEXT_CACHE_WORKERS_KV; // confirmed binding name from wrangler.json
  const cacheKey = `pincode:v1:${code}`;

  // ── 1. KV cache ─────────────────────────────────────────────────────────────
  if (kv) {
    try {
      const cached = await kv.get(cacheKey, "json");
      if (cached) return json(cached);
    } catch (e) {
      console.warn("[pincode] KV cache read failed:", e);
    }
  }

  // ── 2. Delhivery (primary — gives serviceability flags) ─────────────────────
  const dlToken = env.DELHIVERY_API_TOKEN; // confirmed secret name
  if (dlToken) {
    try {
      const dlRes = await fetchWithTimeout(
        `https://track.delhivery.com/c/api/pin-codes/json/?filter_codes=${code}`,
        { headers: { Authorization: `Token ${dlToken}` } }
      );
      if (dlRes.ok) {
        const data = await dlRes.json();
        console.log(`[pincode] Delhivery raw response for ${code}:`, JSON.stringify(data));
        const result = parseDelhiveryResponse(code, data);
        if (result) {
          if (kv) {
            kv.put(cacheKey, JSON.stringify(result), { expirationTtl: CACHE_TTL_CONFIRMED })
              .catch((e: unknown) => console.warn("[pincode] KV write failed:", e));
          }
          return json(result);
        }
      }
    } catch (e) {
      console.warn("[pincode] Delhivery lookup failed, falling back to India Post:", e);
    }
  }

  // ── 3. India Post fallback (no key required, city/state only) ───────────────
  try {
    const postRes = await fetchWithTimeout(
      `https://api.postalpincode.in/pincode/${code}`
    );
    if (postRes.ok) {
      const postData = await postRes.json();
      const po = postData?.[0]?.PostOffice?.[0];
      if (postData?.[0]?.Status === "Success" && po) {
        const result = {
          pincode: code,
          city: titleCase(po.District ?? po.Block ?? ""),
          state: normalizeState(po.State ?? ""),
          serviceable: true,   // unconfirmed — Delhivery is the real check
          cod_available: true,
          source: "indiapost",
        };
        if (kv) {
          kv.put(cacheKey, JSON.stringify(result), { expirationTtl: CACHE_TTL_UNCONFIRMED })
            .catch((e: unknown) => console.warn("[pincode] KV write failed:", e));
        }
        return json(result);
      }
    }
  } catch (e) {
    console.warn("[pincode] India Post fallback failed:", e);
  }

  // ── 4. Not found — frontend stays editable ──────────────────────────────────
  return json({ error: "Pincode not found" }, 404);
};

// ─── Parse Delhivery response ─────────────────────────────────────────────────
// NOTE: If wrangler tail shows different field names, fix them here only.
function parseDelhiveryResponse(code: string, data: unknown) {
  const response = data as {
    delivery_codes?: Array<{
      postal_code?: {
        district?: string;
        city?: string;
        state_code?: string;
        state?: string;
        is_oda?: string;
        cod?: string;
      };
    }>;
  } | null;
  // Delhivery returns [] for non-serviceable pincodes
  if (!response?.delivery_codes?.length) return null;

  const entry = response.delivery_codes[0]?.postal_code;
  if (!entry) return null;

  const city = titleCase(entry.district || entry.city || "");
  const state = normalizeState(entry.state_code || entry.state || "");
  if (!city || !state) return null;

  return {
    pincode: code,
    city,
    state,
    serviceable: entry.is_oda !== "Y",
    cod_available: entry.cod === "Y",
    source: "delhivery",
  };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function fetchWithTimeout(url: string, options: RequestInit = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function titleCase(str: string) {
  return str
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// Maps Delhivery state codes → exact strings used in checkout <select> options.
// These MUST match character-for-character with the INDIAN_STATES array in checkout/page.tsx.
const STATE_CODE_MAP: Record<string, string> = {
  AP: "Andhra Pradesh",       AR: "Arunachal Pradesh",   AS: "Assam",
  BR: "Bihar",                CG: "Chhattisgarh",         CT: "Chhattisgarh",
  GA: "Goa",                  GJ: "Gujarat",              HR: "Haryana",
  HP: "Himachal Pradesh",     JH: "Jharkhand",            KA: "Karnataka",
  KL: "Kerala",               MP: "Madhya Pradesh",       MH: "Maharashtra",
  MN: "Manipur",              ML: "Meghalaya",            MZ: "Mizoram",
  NL: "Nagaland",             OD: "Odisha",               OR: "Odisha",
  PB: "Punjab",               RJ: "Rajasthan",            SK: "Sikkim",
  TN: "Tamil Nadu",           TS: "Telangana",            TG: "Telangana",
  TR: "Tripura",              UP: "Uttar Pradesh",        UK: "Uttarakhand",
  UA: "Uttarakhand",          WB: "West Bengal",
  AN: "Andaman and Nicobar Islands",
  CH: "Chandigarh",
  DH: "Dadra and Nagar Haveli and Daman and Diu",
  DD: "Dadra and Nagar Haveli and Daman and Diu",
  DL: "Delhi",                JK: "Jammu and Kashmir",
  LA: "Ladakh",               LD: "Lakshadweep",
  PY: "Puducherry",
};

function normalizeState(input: string): string {
  if (!input) return "";
  const key = input.trim().toUpperCase();
  // 2-letter code → full name
  if (STATE_CODE_MAP[key]) return STATE_CODE_MAP[key];
  // Already a full name — fix casing only
  return titleCase(input);
}
