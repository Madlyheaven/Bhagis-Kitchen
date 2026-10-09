// ─── GET /api/orders/[id]/track ───────────────────────────────────────────────
// Returns live Delhivery tracking status for an order.
// Caches the result in Cloudflare KV for 5 minutes to avoid hitting
// Delhivery rate limits on repeated page loads.
//
// Phase 2 extension point: rate-limit this route via KV counter or CF rules.

import { eq } from "drizzle-orm";
import { getDb } from "../../../../lib/db";
import { orders } from "../../../../drizzle/schema";
import { trackDelhiveryShipment } from "../../../../lib/delhivery";
import { verifyOrderToken } from "../../../../lib/order-token";

const CACHE_TTL_SECONDS = 300; // 5 minutes
const KV_KEY_PREFIX = "delhivery_track:";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const req = context.request;
  const env = context.env;

  if (!env?.DB) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }

  const rawOrderId = context.params.id;
  const orderId = parseInt(Array.isArray(rawOrderId) ? rawOrderId[0] : rawOrderId, 10);
  if (isNaN(orderId)) {
    return Response.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const token = new URL(req.url).searchParams.get("token") ?? "";
  const tokenSecret = env.ORDER_TOKEN_SECRET ?? env.RAZORPAY_KEY_SECRET;
  const tokenIsValid = tokenSecret
    ? await verifyOrderToken(`tracking:${orderId}`, token, tokenSecret)
    : false;
  if (!tokenIsValid) {
    return Response.json({ error: "Forbidden." }, { status: 403 });
  }

  const db = getDb(env.DB);

  // ── Fetch order — only expose paid orders ─────────────────────────────────
  const [order] = await db
    .select({
      id: orders.id,
      paymentStatus: orders.paymentStatus,
      delhiveryWaybill: orders.delhiveryWaybill,
      delhiveryTrackingUrl: orders.delhiveryTrackingUrl,
      status: orders.status,
    })
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order || order.paymentStatus !== "paid") {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }

  if (!order.delhiveryWaybill) {
    return Response.json({
      ok: true,
      stage: "placed",
      label: "Order Placed",
      detail: "Your order is confirmed and being prepared for shipment.",
      updatedAt: null,
      waybill: null,
      isDelivered: false,
      cached: false,
    });
  }

  const kvKey = `${KV_KEY_PREFIX}${order.delhiveryWaybill}`;

  // ── Try KV cache first ────────────────────────────────────────────────────
  if (env.NEXT_CACHE_WORKERS_KV) {
    try {
      const cached = await env.NEXT_CACHE_WORKERS_KV.get(kvKey, "json");
      if (cached) {
        return Response.json({ ok: true, ...(cached as object), cached: true });
      }
    } catch {
      // KV read failure is non-fatal — fall through to live API
    }
  }

  // ── Fetch live status from Delhivery ──────────────────────────────────────
  const status = await trackDelhiveryShipment(order.delhiveryWaybill, env);


  // ── Write to KV cache ─────────────────────────────────────────────────────
  if (env.NEXT_CACHE_WORKERS_KV) {
    try {
      await env.NEXT_CACHE_WORKERS_KV.put(kvKey, JSON.stringify(status), {
        expirationTtl: CACHE_TTL_SECONDS,
      });
    } catch {
      // KV write failure is non-fatal
    }
  }

  return Response.json({ ok: true, ...status, cached: false });
}
