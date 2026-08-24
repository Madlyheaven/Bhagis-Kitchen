// ─── lib/delhivery.ts ─────────────────────────────────────────────────────────
// Delhivery Express API integration.
//
// Exports:
//   • getDelhiveryRate(params, env)    — fetch shipping rate for a pincode pair
//   • createDelhiveryShipment(params, env) — create a shipment after payment
//   • trackDelhiveryShipment(waybill, env) — track by AWB number
//
// Rate-calculation rule (applied in applyShippingRule):
//   rate = max(49, roundUpToFive(delhiveryCharge + 15))
//   where roundUpToFive(n) = Math.ceil(n / 5) * 5
// ─────────────────────────────────────────────────────────────────────────────

const DELHIVERY_BASE_URL = "https://track.delhivery.com";

// ── Shipping rule ─────────────────────────────────────────────────────────────
export const FREE_SHIPPING_THRESHOLD = 1499; // ₹1499+ → free shipping
const MARKUP = 15;                            // ₹15 added to every Delhivery rate
const MIN_SHIPPING = 49;                      // floor: never less than ₹49

/** Round up to the nearest multiple of ₹5 */
function roundUpToFive(n: number): number {
  return Math.ceil(n / 5) * 5;
}

/**
 * Apply the business shipping rule to a raw Delhivery charge (in ₹).
 *  1. Add ₹15 markup
 *  2. Round UP to next ₹5 multiple
 *  3. Enforce minimum of ₹49
 *
 * Examples:
 *   72  → 72+15=87  → ceil(87/5)*5=90  → 90
 *   40  → 40+15=55  → ceil(55/5)*5=55  → 55
 *   20  → 20+15=35  → ceil(35/5)*5=35  → max(49,35)=49
 */
export function applyShippingRule(delhiveryCharge: number): number {
  const withMarkup = delhiveryCharge + MARKUP;
  const rounded = roundUpToFive(withMarkup);
  return Math.max(MIN_SHIPPING, rounded);
}

// ─────────────────────────────────────────────────────────────────────────────
// Rate check
// ─────────────────────────────────────────────────────────────────────────────

export interface RateParams {
  /** Weight of shipment in kg (product + packaging) */
  weightKg: number;
  /** Destination pincode */
  destinationPin: string;
}

export type RateResult =
  | {
      ok: true;
      /** The final shipping fee after markup + rounding (₹) */
      fee: number;
      /** The raw Delhivery charge before our markup (₹) */
      rawCharge: number;
      /** Whether this order qualifies for free shipping (subtotal ≥ ₹1499) */
      isFree: boolean;
    }
  | {
      ok: false;
      error: string;
      fee: number; // fallback fee
      rawCharge: number;
    };


const ORIGIN_PIN = "501510"; // Bhagi's Kitchen pickup pincode

/**
 * Box dimensions by total package weight (product + packaging).
 *  < 500g   → 12×12×12 cm  (volumetric = 345 g)
 *  500g–1kg → 16×16×16 cm  (volumetric = 819 g)
 *  ≥ 1kg    → 22×28×16 cm  (volumetric = 1971 g)
 */
function getBoxDimensions(grams: number): { l: number; b: number; h: number } {
  if (grams < 500)  return { l: 12, b: 12, h: 12 };
  if (grams < 1000) return { l: 16, b: 16, h: 16 };
  return { l: 22, b: 28, h: 16 };
}

/**
 * Fetch shipping rate from Delhivery Rate API (Surface / Pre-paid).
 * Computes volumetric weight from box dimensions and uses
 * chargeable weight = max(actual, volumetric, 500g) as cgm.
 *
 * API: GET /api/kinko/v1/invoice/charges/.json?
 *        md=S&ss=Delivered&d_pin=<dest>&o_pin=<origin>&cgm=<grams>&pt=Pre-paid&cl=<client>
 */
export async function getDelhiveryRate(
  params: RateParams,
  env: Record<string, string | undefined>
): Promise<{ ok: boolean; fee: number; rawCharge: number; error?: string; isFree?: boolean }> {
  const token = env.DELHIVERY_API_TOKEN;
  const clientName = env.DELHIVERY_CLIENT_NAME; // optional — token already identifies account
  if (!token) {
    console.warn("[delhivery] DELHIVERY_API_TOKEN not set");
    return { ok: false, fee: 0, rawCharge: 0, error: "Token not configured" };
  }

  // Actual weight in grams
  const actualGrams = Math.round(params.weightKg * 1000);

  // Box dimensions based on weight tier
  const { l, b, h } = getBoxDimensions(actualGrams);

  // Volumetric weight (g) = L * B * H / 5  (since vol_kg = L*B*H/5000)
  const volumetricGrams = Math.round((l * b * h) / 5);

  // Delhivery bills on chargeable weight = max(actual, volumetric), floor 500g
  const chargeableGrams = Math.max(500, actualGrams, volumetricGrams);

  console.info(
    `[delhivery] actual=${actualGrams}g  vol=${volumetricGrams}g (${l}x${b}x${h}cm)  chargeable=${chargeableGrams}g`
  );

  const url = new URL(`${DELHIVERY_BASE_URL}/api/kinko/v1/invoice/charges/.json`);
  url.searchParams.set("md",    "S");                        // Surface shipping
  url.searchParams.set("ss",    "Delivered");                // required filter param
  url.searchParams.set("d_pin", params.destinationPin);
  url.searchParams.set("o_pin", ORIGIN_PIN);
  url.searchParams.set("cgm",   String(chargeableGrams));    // chargeable grams
  url.searchParams.set("pt",    "Pre-paid");
  if (clientName) url.searchParams.set("cl", clientName); // registered client name (optional)

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Token ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[delhivery] Rate API error:", res.status, text);
      return { ok: false, fee: 0, rawCharge: 0, error: `API error ${res.status}` };

    }

    const data: any = await res.json();

    // Delhivery returns an array of charge objects
    // We look for total_amount or freight_charge in the first result
    const charges = Array.isArray(data) ? data[0] : data;
    const rawCharge =
      Number(charges?.total_amount ?? charges?.freight_charge ?? charges?.total ?? 0);

    if (!rawCharge || rawCharge <= 0) {
      console.warn("[delhivery] Could not parse charge from response:", data);
      // Pincode may not be serviceable — return a clear error
      return {
        ok: false,
        fee: 99,
        rawCharge: 0,
        error: "Pincode may not be serviceable by Delhivery",
      };
    }

    const fee = applyShippingRule(rawCharge);
    return { ok: true, fee, rawCharge, isFree: false };
  } catch (err) {
    console.error("[delhivery] Fetch failed:", err);
    return { ok: false, fee: 0, rawCharge: 0, error: String(err) };

  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Shipment creation (called after payment is verified)
// ─────────────────────────────────────────────────────────────────────────────

export interface CreateShipmentParams {
  orderId: string;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  pincode: string;
  state: string;
  city: string;
  orderValue: number;
  totalWeightKg: number;
  items: { name: string; quantity: number; price: number }[];
  pickupLocation: string;
  sellerName: string;
  sellerAddress: string;
  sellerPincode: string;
  sellerPhone: string;
}

export interface ShipmentResult {
  success: boolean;
  waybill?: string;
  trackingUrl?: string;
  error?: string;
}

export async function createDelhiveryShipment(
  params: CreateShipmentParams,
  env: Record<string, string | undefined>
): Promise<ShipmentResult> {
  const token = env.DELHIVERY_API_TOKEN;
  if (!token) {
    return { success: false, error: "DELHIVERY_API_TOKEN not configured" };
  }

  const productDesc = params.items.map((i) => `${i.name} x${i.quantity}`).join(", ");
  const weightKg = Math.max(0.5, params.totalWeightKg);

  const shipmentData = {
    format: "json",
    data: JSON.stringify({
      shipments: [
        {
          name: params.customerName,
          add: params.addressLine,
          pin: params.pincode,
          city: params.city,
          state: params.state,
          country: "India",
          phone: params.customerPhone,
          order: `BK-${params.orderId}`,
          payment_mode: "Prepaid",
          return_pin: params.sellerPincode,
          return_city: "Hyderabad",
          return_phone: params.sellerPhone,
          return_add: params.sellerAddress,
          return_name: params.sellerName,
          return_state: "Telangana",
          return_country: "India",
          products_desc: productDesc,
          hsn_code: "21069099",
          cod_amount: 0,
          order_date: new Date().toISOString(),
          total_amount: params.orderValue,
          seller_add: params.sellerAddress,
          seller_name: params.sellerName,
          seller_inv: `BK-${params.orderId}`,
          quantity: params.items.reduce((s, i) => s + i.quantity, 0),
          weight: weightKg,
          waybill: "",
          shipment_width: 20,
          shipment_height: 15,
          shipment_length: 25,
          fragile_shipment: false,
          pickup_location: params.pickupLocation,
          vendor_outward_id: `BK-${params.orderId}`,
        },
      ],
    }),
  };

  try {
    const formBody = Object.entries(shipmentData)
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join("&");

    const res = await fetch(`${DELHIVERY_BASE_URL}/api/cmu/create.json`, {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formBody,
    });

    const data: any = await res.json();

    if (!res.ok || data.upload_wbn === false || !data.packages?.[0]?.waybill) {
      return {
        success: false,
        error: data.rmk ?? data.error ?? `API error ${res.status}`,
      };
    }

    const waybill = data.packages[0].waybill;
    return {
      success: true,
      waybill,
      trackingUrl: `https://www.delhivery.com/track/package/${waybill}`,
    };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Tracking
// ─────────────────────────────────────────────────────────────────────────────

export async function trackDelhiveryShipment(
  waybill: string,
  env?: Record<string, string | undefined>
): Promise<{
  stage: string;
  label: string;
  detail: string;
  updatedAt: string | null;
  waybill: string;
  isDelivered: boolean;
}> {
  const token = env?.DELHIVERY_API_TOKEN;
  if (!token) {
    return { stage: "unknown", label: "Token missing", detail: "", updatedAt: null, waybill, isDelivered: false };
  }

  try {
    const res = await fetch(
      `${DELHIVERY_BASE_URL}/api/v1/packages/json/?waybill=${waybill}&verbose=false`,
      { headers: { Authorization: `Token ${token}` } }
    );
    const data: any = await res.json();
    const pkg = data?.ShipmentData?.[0]?.Shipment;

    if (!pkg) {
      return { stage: "unknown", label: "No data", detail: "Tracking info not available yet.", updatedAt: null, waybill, isDelivered: false };
    }

    const status: string = pkg.Status?.Status ?? "In Transit";
    const isDelivered = status.toLowerCase().includes("delivered");

    return {
      stage: status.toLowerCase().replace(/\s+/g, "_"),
      label: status,
      detail: pkg.Status?.Instructions ?? "",
      updatedAt: pkg.Status?.StatusDateTime ?? null,
      waybill,
      isDelivered,
    };
  } catch (err) {
    return { stage: "error", label: "Tracking error", detail: String(err), updatedAt: null, waybill, isDelivered: false };
  }
}
