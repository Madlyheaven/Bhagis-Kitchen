// ─── GET /api/orders/[id] ────────────────────────────────────────────────────
// Fetches a single confirmed order with its items for the confirmation page.
// Only exposes paid orders to prevent order-fishing.


import { eq } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { orders, orderItems } from "../../../drizzle/schema";

export const onRequestGet = async (context: any) => {
  const req = context.request;
  const params = context.params;

  const d1 = context.env.DB;
  if (!d1) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }

  const orderId = parseInt(params.id, 10);
  if (isNaN(orderId)) {
    return Response.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const db = getDb(d1);

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }

  // Only expose paid orders to avoid order-fishing
  if (order.paymentStatus !== "paid") {
    return Response.json({ error: "Order not found." }, { status: 404 });
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  return Response.json({ order, items });
}
