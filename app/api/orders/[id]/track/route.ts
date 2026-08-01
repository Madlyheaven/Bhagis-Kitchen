// ─── GET /api/orders/[id]/track ───────────────────────────────────────────────
// Returns live Delhivery tracking status for an order.
// Caches the result in Cloudflare KV for 5 minutes to avoid hitting
// Delhivery rate limits on repeated page loads.
//
// Phase 2 extension point: rate-limit this route via KV counter or CF rules.

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders } from "@/drizzle/schema";
import { trackDelhiveryShipment } from "@/lib/delhivery";

const CACHE_TTL_SECONDS = 300; // 5 minutes
const KV_KEY_PREFIX = "delhivery_track:";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  const env = (req as any).cf?.env as
    | { DB: any; NEXT_CACHE_WORKERS_KV?: any }
    | undefined;

  if (!env?.DB) {
    return NextResponse.json({ error: "Database not available." }, { status: 503 });
  }

  const resolvedParams = await params;
  const orderId = parseInt(resolvedParams.id, 10);
  if (isNaN(orderId)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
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
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // ── If no waybill yet, return the current DB status as a stage ────────────
  if (!order.delhiveryWaybill) {
    return NextResponse.json({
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
        return NextResponse.json({ ok: true, ...(cached as object), cached: true });
      }
    } catch {
      // KV read failure is non-fatal — fall through to live API
    }
  }

  // ── Fetch live status from Delhivery ──────────────────────────────────────
  const status = await trackDelhiveryShipment(order.delhiveryWaybill);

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

  return NextResponse.json({ ok: true, ...status, cached: false });
}
