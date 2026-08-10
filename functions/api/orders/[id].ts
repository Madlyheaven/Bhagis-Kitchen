// ─── GET /api/orders/[id] ────────────────────────────────────────────────────
// Fetches a single confirmed order with its items for the confirmation page.
// Only exposes paid orders to prevent order-fishing.


import { eq } from "drizzle-orm";
import { getDb } from "../../../lib/db";
import { orders, orderItems, products } from "../../../drizzle/schema";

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
    .select({
      id: orderItems.id,
      productName: orderItems.productName,
      quantity: orderItems.quantity,
      unitPrice: orderItems.unitPrice,
      totalPrice: orderItems.totalPrice,
      imageKey: orderItems.imageKey,
      weightGrams: products.weightGrams,
    })
    .from(orderItems)
    .leftJoin(products, eq(orderItems.productId, products.id))
    .where(eq(orderItems.orderId, orderId));

  return Response.json({ order, items, r2Url: context.env.R2_PUBLIC_URL });
}
