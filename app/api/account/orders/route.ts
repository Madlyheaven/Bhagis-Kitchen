// ─── app/api/account/orders/route.ts ─────────────────────────────────────────
// GET /api/account/orders
// Returns the authenticated customer's order history (with items).
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { validateSessionFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { orders, orderItems } from "@/drizzle/schema";
import { eq, desc } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const cfEnv = (request as any).cf ?? (process.env as any);
    const d1 = cfEnv.DB ?? (process.env as any).DB;
    if (!d1) return NextResponse.json({ orders: [] });

    const { user } = await validateSessionFromRequest(d1);
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const db = getDb(d1);

    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, Number(user.id)))
      .orderBy(desc(orders.createdAt))
      .limit(50);

    const enriched = await Promise.all(
      userOrders.map(async (order) => {
        const items = await db
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, order.id));
        return { ...order, items };
      })
    );

    return NextResponse.json({ orders: enriched });
  } catch (err) {
    console.error("[account/orders]", err);
    return NextResponse.json({ orders: [] });
  }
}
