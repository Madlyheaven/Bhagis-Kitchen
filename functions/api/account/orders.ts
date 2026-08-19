// functions/api/account/orders.ts
// GET /api/account/orders
// Returns the authenticated customer's order history (with items).

import { validateSessionFromRequest } from "../../../lib/auth";
import { getDb } from "../../../lib/db";
import { orders, orderItems } from "../../../drizzle/schema";
import { eq, desc } from "drizzle-orm";

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  try {
    const d1 = env.DB;
    if (!d1) return Response.json({ orders: [] });

    const { user } = await validateSessionFromRequest(d1, request);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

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

    return Response.json({ orders: enriched });
  } catch (err) {
    console.error("[account/orders]", err);
    return Response.json({ orders: [] });
  }
};
