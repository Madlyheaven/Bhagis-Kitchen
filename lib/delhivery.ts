// ─── Bhagi's Kitchen — Delhivery API Helper ──────────────────────────────────
// Uses Delhivery's Express API (Bearer Token auth).
// Shipments are created as PREPAID (Razorpay handles payment).
// API docs: https://developers.delhivery.com/

const DELHIVERY_API_BASE = "https://track.delhivery.com";
const DELHIVERY_TEST_BASE = "https://staging-express.delhivery.com";

function getDelhiveryBase() {
  // Use explicit DELHIVERY_TEST_MODE=true to force staging URL.
  // Cannot rely on NODE_ENV — Cloudflare Workers always report "production".
  return process.env.DELHIVERY_TEST_MODE === "true"
    ? DELHIVERY_TEST_BASE
    : DELHIVERY_API_BASE;
}

function getDelhiveryToken(): string {
  const token = process.env.DELHIVERY_API_TOKEN;
  if (!token) {
    throw new Error(
      "DELHIVERY_API_TOKEN is not set. Please add it to your .env file. " +
        "You can find it in your Delhivery seller dashboard under Settings → API."
    );
  }
  return token;
}

export interface DelhiveryShipmentPayload {
  orderId: string;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  pincode: string;
  state: string;
  city: string;
  orderValue: number;
  items: Array<{ name: string; quantity: number; price: number }>;
  pickupLocation: string;
  sellerName: string;
  sellerAddress: string;
  sellerPincode: string;
  sellerPhone: string;
}

export interface DelhiveryShipmentResult {
  success: boolean;
  waybill?: string;
  trackingUrl?: string;
  error?: string;
  rawResponse?: unknown;
}

// ── User-facing tracking stages ───────────────────────────────────────────────
export type TrackingStage =
  | "placed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "failed";

export interface TrackingStatus {
  stage: TrackingStage;
  label: string;
  detail: string;
  updatedAt: string | null;
  waybill: string;
  isDelivered: boolean;
}

/**
 * Maps Delhivery internal status codes to user-facing stages.
 * Source: https://developers.delhivery.com/reference/status-codes
 */
function mapDelhiveryStatus(statusCode: string, statusDetails: string): TrackingStage {
  const code = (statusCode ?? "").toUpperCase();
  const detail = (statusDetails ?? "").toUpperCase();

  if (code === "DL" || detail.includes("DELIVERED")) return "delivered";
  if (code === "OFD" || detail.includes("OUT FOR DELIVERY")) return "out_for_delivery";
  if (
    code === "IT" ||
    code === "PKD" ||
    code === "IDC" ||
    detail.includes("IN TRANSIT") ||
    detail.includes("PICKED")
  )
    return "shipped";
  if (code === "CANC" || code === "RTD" || code === "RTO" || detail.includes("RETURN"))
    return "failed";

  // Default: still being processed at origin
  return "placed";
}

const STAGE_LABELS: Record<TrackingStage, { label: string; detail: string }> = {
  placed: { label: "Order Placed", detail: "Your order has been received and is being prepared for pickup." },
  shipped: { label: "Shipped", detail: "Your order is on its way to you." },
  out_for_delivery: { label: "Out for Delivery", detail: "Your delivery partner is on their way to your address." },
  delivered: { label: "Delivered", detail: "Your order has been delivered. Enjoy!" },
  failed: { label: "Could Not Deliver", detail: "There was an issue with delivery. Please contact us." },
};

/**
 * Creates a prepaid shipment in Delhivery.
 * Call this ONLY after payment is verified.
 */
export async function createDelhiveryShipment(
  payload: DelhiveryShipmentPayload
): Promise<DelhiveryShipmentResult> {
  const token = getDelhiveryToken();
  const base = getDelhiveryBase();

  const shipmentData = {
    shipments: [
      {
        name: payload.customerName,
        add: payload.addressLine,
        pin: payload.pincode,
        city: payload.city,
        state: payload.state,
        country: "India",
        phone: payload.customerPhone,
        order: payload.orderId,
        payment_mode: "Prepaid",
        return_pin: payload.sellerPincode,
        return_city: "Hyderabad",
        return_phone: payload.sellerPhone,
        return_add: payload.sellerAddress,
        return_name: payload.sellerName,
        return_country: "India",
        products_desc: payload.items
          .map((i) => `${i.name} x${i.quantity}`)
          .join(", "),
        hsn_code: "",
        cod_amount: "0",
        order_date: new Date().toISOString(),
        total_amount: String(payload.orderValue),
        seller_add: payload.sellerAddress,
        seller_name: payload.sellerName,
        seller_inv: payload.orderId,
        quantity: String(payload.items.reduce((s, i) => s + i.quantity, 0)),
        waybill: "",
        shipment_width: "15",
        shipment_height: "10",
        weight: "500",
        shipment_length: "20",
        pickup_location: payload.pickupLocation,
        invoice_amount: String(payload.orderValue),
        utm_source: "API",
      },
    ],
    pickup_location: {
      name: payload.pickupLocation,
    },
  };

  try {
    const response = await fetch(`${base}/api/cmu/create.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
      body: JSON.stringify(shipmentData),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[Delhivery] API error:", data);
      return {
        success: false,
        error: `Delhivery API error: ${response.status}`,
        rawResponse: data,
      };
    }

    const pkg = data?.packages?.[0];
    if (pkg && pkg.waybill) {
      return {
        success: true,
        waybill: pkg.waybill,
        trackingUrl: `https://www.delhivery.com/track/package/${pkg.waybill}`,
        rawResponse: data,
      };
    }

    if (data?.upload_wbn) {
      return {
        success: true,
        waybill: data.upload_wbn,
        trackingUrl: `https://www.delhivery.com/track/package/${data.upload_wbn}`,
        rawResponse: data,
      };
    }

    return {
      success: false,
      error: "Unexpected response from Delhivery",
      rawResponse: data,
    };
  } catch (err) {
    console.error("[Delhivery] Network error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}

/**
 * Fetches live tracking status for a waybill from Delhivery.
 * Returns a normalised TrackingStatus for display in the UI.
 */
export async function trackDelhiveryShipment(
  waybill: string
): Promise<TrackingStatus> {
  const token = getDelhiveryToken();
  const base = getDelhiveryBase();

  try {
    const res = await fetch(
      `${base}/api/v1/packages/json/?waybill=${encodeURIComponent(waybill)}`,
      {
        headers: { Authorization: `Token ${token}` },
      }
    );

    if (!res.ok) {
      throw new Error(`Delhivery tracking API returned ${res.status}`);
    }

    const data = await res.json();
    const pkg = data?.ShipmentData?.[0]?.Shipment;

    if (!pkg) {
      return {
        stage: "placed",
        ...STAGE_LABELS["placed"],
        updatedAt: null,
        waybill,
        isDelivered: false,
      };
    }

    const statusCode: string = pkg.Status?.Status ?? "";
    const statusDetail: string = pkg.Status?.Instructions ?? "";
    const updatedAt: string | null = pkg.Status?.StatusDateTime ?? null;

    const stage = mapDelhiveryStatus(statusCode, statusDetail);
    return {
      stage,
      ...STAGE_LABELS[stage],
      updatedAt,
      waybill,
      isDelivered: stage === "delivered",
    };
  } catch (err) {
    console.error("[Delhivery] Track error:", err);
    // Return a safe fallback — never crash the UI
    return {
      stage: "placed",
      ...STAGE_LABELS["placed"],
      updatedAt: null,
      waybill,
      isDelivered: false,
    };
  }
}
