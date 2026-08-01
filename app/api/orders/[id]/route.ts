// ─── GET /api/orders/[id] ────────────────────────────────────────────────────
// Fetches a single confirmed order with its items for the confirmation page.
// Only exposes paid orders to prevent order-fishing.

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { orders, orderItems } from "@/drizzle/schema";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  const d1 = (req as any).cf?.env?.DB as any | undefined;
  if (!d1) {
    return NextResponse.json({ error: "Database not available." }, { status: 503 });
  }

  const resolvedParams = await params;
  const orderId = parseInt(resolvedParams.id, 10);
  if (isNaN(orderId)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const db = getDb(d1);

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Only expose paid orders to avoid order-fishing
  if (order.paymentStatus !== "paid") {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));

  return NextResponse.json({ order, items });
}
