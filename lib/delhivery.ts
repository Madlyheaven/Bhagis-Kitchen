const DELHIVERY_BASE_URL = "https://track.delhivery.com";

type DelhiveryEnvironment = {
  DELHIVERY_API_TOKEN?: string;
  DELHIVERY_CLIENT_NAME?: string;
};

// ── Shipping rule ─────────────────────────────────────────────────────────────
const MARKUP = 12; // ₹12 handling margin added to the carrier rate
const MIN_SHIPPING = 59; // floor: never less than ₹59

function roundUpToFive(n: number): number {
  return Math.ceil(n / 5) * 5;
}

export function applyShippingRule(delhiveryCharge: number): number {
  const withMarkup = delhiveryCharge + MARKUP;
  const rounded = roundUpToFive(withMarkup);
  return Math.max(MIN_SHIPPING, rounded);
}
export interface RateParams {
  weightKg: number;
  destinationPin: string;
}

export type RateResult =
  | {
      ok: true;
      fee: number;
      rawCharge: number;
      isFree: boolean;
    }
  | {
      ok: false;
      error: string;
      fee: number;
      rawCharge: number;
    };

const ORIGIN_PIN = "501510";

function getBoxDimensions(grams: number): { l: number; b: number; h: number } {
  if (grams < 500) return { l: 14, b: 13, h: 13 };
  if (501 <= grams && grams <= 1000) return { l: 16, b: 16, h: 16 };
  return { l: 22, b: 28, h: 16 };
}

export async function getDelhiveryRate(
  params: RateParams,
  env: DelhiveryEnvironment,
): Promise<{
  ok: boolean;
  fee: number;
  rawCharge: number;
  error?: string;
  isFree?: boolean;
}> {
  const token = env.DELHIVERY_API_TOKEN;
  const clientName = env.DELHIVERY_CLIENT_NAME; // optional — token already identifies account
  if (!token) {
    console.warn("[delhivery] DELHIVERY_API_TOKEN not set");
    return { ok: false, fee: 0, rawCharge: 0, error: "Token not configured" };
  }

  const actualGrams = Math.round(params.weightKg * 1000);

  const { l, b, h } = getBoxDimensions(actualGrams);

  const volumetricGrams = Math.round((l * b * h) / 5);

  const chargeableGrams = Math.max(actualGrams, volumetricGrams);

  console.info(
    `[delhivery] actual=${actualGrams}g  vol=${volumetricGrams}g (${l}x${b}x${h}cm)  chargeable=${chargeableGrams}g`,
  );

  const url = new URL(
    `${DELHIVERY_BASE_URL}/api/kinko/v1/invoice/charges/.json`,
  );
  url.searchParams.set("md", "S"); // Surface shipping
  url.searchParams.set("ss", "Delivered"); // required filter param
  url.searchParams.set("d_pin", params.destinationPin);
  url.searchParams.set("o_pin", ORIGIN_PIN);
  url.searchParams.set("cgm", String(chargeableGrams)); // chargeable grams
  url.searchParams.set("pt", "Pre-paid");
  if (clientName) url.searchParams.set("cl", clientName); // registered client name (optional)

  try {
    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Token ${token}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[delhivery] Rate API error:", res.status, text);
      return {
        ok: false,
        fee: 0,
        rawCharge: 0,
        error: `API error ${res.status}`,
      };
    }

    const data = await res.json();

    const charges = Array.isArray(data) ? data[0] : data;
    const rawCharge = Number(
      charges?.total_amount ?? charges?.freight_charge ?? charges?.total ?? 0,
    );

    if (!rawCharge || rawCharge <= 0) {
      console.warn("[delhivery] Could not parse charge from response:", data);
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

// ─── Pincode Serviceability ───────────────────────────────────────────────────
// GET /c/api/pin-codes/json/?filter_codes=PINCODE
// Returns [] for NSZ (non-serviceable), [{remark:"Embargo"}] for temporary NSZ,
// [{remark:""}] for fully serviceable.

export async function checkPincodeServiceability(
  pincode: string,
  env: DelhiveryEnvironment,
): Promise<{ serviceable: boolean; embargo: boolean; error?: string }> {
  const token = env.DELHIVERY_API_TOKEN;
  if (!token) {
    // No token — fail open so checkout isn't blocked during local dev
    return { serviceable: true, embargo: false };
  }

  try {
    const res = await fetch(
      `${DELHIVERY_BASE_URL}/c/api/pin-codes/json/?filter_codes=${pincode}`,
      {
        headers: { Authorization: `Token ${token}` },
        signal: AbortSignal.timeout(8_000),
      },
    );

    if (!res.ok) {
      console.warn("[delhivery] Serviceability check failed:", res.status);
      return { serviceable: true, embargo: false }; // fail open
    }

    const data = (await res.json()) as Array<{ remark?: string }>;

    if (!Array.isArray(data) || data.length === 0) {
      // Empty array = pincode not in Delhivery network (NSZ)
      return { serviceable: false, embargo: false };
    }

    const remark: string = data[0]?.remark ?? "";
    if (remark === "Embargo") {
      return { serviceable: false, embargo: true };
    }

    return { serviceable: true, embargo: false };
  } catch (err) {
    console.error("[delhivery] Serviceability check error:", err);
    return { serviceable: true, embargo: false }; // fail open
  }
}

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
  env: DelhiveryEnvironment,
): Promise<ShipmentResult> {
  const token = env.DELHIVERY_API_TOKEN;
  if (!token) {
    return { success: false, error: "DELHIVERY_API_TOKEN not configured" };
  }

  const productDesc = params.items
    .map((i) => `${i.name} x${i.quantity}`)
    .join(", ");
  // Delhivery weight field expects GRAMS (not kg)
  const weightKg = Math.max(0.05, params.totalWeightKg);
  const weightGrams = Math.round(weightKg * 1000);
  const dims = getBoxDimensions(weightGrams);

  const shipmentData = {
    format: "json",
    data: JSON.stringify({
      // pickup_location must be a TOP-LEVEL object per Delhivery API spec
      pickup_location: { name: params.pickupLocation },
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
          cod_amount: "0",
          order_date: new Date().toISOString(),
          total_amount: String(params.orderValue),
          seller_add: params.sellerAddress,
          seller_name: params.sellerName,
          seller_inv: `BK-${params.orderId}`,
          quantity: String(params.items.reduce((s, i) => s + i.quantity, 0)),
          weight: String(weightGrams),
          waybill: "",
          shipment_width: String(dims.b),
          shipment_height: String(dims.h),
          shipment_length: String(dims.l),
          fragile_shipment: "false",
          vendor_outward_id: `BK-${params.orderId}`,
        },
      ],
    }),
  };

  try {
    const formBody = Object.entries(shipmentData)
      .map(
        ([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
      )
      .join("&");

    const res = await fetch(`${DELHIVERY_BASE_URL}/api/cmu/create.json`, {
      method: "POST",
      headers: {
        Authorization: `Token ${token}`,
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: formBody,
      signal: AbortSignal.timeout(12_000),
    });

    const data = await res.json();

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
  env?: DelhiveryEnvironment,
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
    return {
      stage: "unknown",
      label: "Token missing",
      detail: "",
      updatedAt: null,
      waybill,
      isDelivered: false,
    };
  }

  try {
    const res = await fetch(
      `${DELHIVERY_BASE_URL}/api/v1/packages/json/?waybill=${waybill}&verbose=false`,
      {
        headers: { Authorization: `Token ${token}` },
        signal: AbortSignal.timeout(8_000),
      },
    );
    const data = await res.json();
    const pkg = data?.ShipmentData?.[0]?.Shipment;

    if (!pkg) {
      return {
        stage: "unknown",
        label: "No data",
        detail: "Tracking info not available yet.",
        updatedAt: null,
        waybill,
        isDelivered: false,
      };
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
    return {
      stage: "error",
      label: "Tracking error",
      detail: String(err),
      updatedAt: null,
      waybill,
      isDelivered: false,
    };
  }
}
