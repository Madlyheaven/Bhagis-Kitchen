// functions/api/admin/orders.ts
// GET  /api/admin/orders?status=<status>&page=<n>  — list orders
// PATCH /api/admin/orders  { orderId, status }     — update order status
// Admin only.

import { validateSessionFromRequest } from "../../../lib/auth";
import { getDb } from "../../../lib/db";
import { orders, orderItems, orderStatusHistory } from "../../../drizzle/schema";
import { eq, desc, and } from "drizzle-orm";

const ORDERS_PER_PAGE = 20;

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const statusFilter = searchParams.get("status") ?? "";
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const offset = (page - 1) * ORDERS_PER_PAGE;

  const db = getDb(d1);

  const query = db
    .select()
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(ORDERS_PER_PAGE)
    .offset(offset);

  const rows = statusFilter
    ? await query.where(eq(orders.status, statusFilter as any))
    : await query;

  // Attach items to each order
  const enriched = await Promise.all(
    rows.map(async (order) => {
      const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      return { ...order, items };
    })
  );

  return Response.json({ orders: enriched, page, perPage: ORDERS_PER_PAGE });
};

export const onRequestPatch = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  const { orderId, status, note } = body ?? {};

  if (!orderId || !status) {
    return Response.json({ error: "orderId and status are required" }, { status: 400 });
  }

  const db = getDb(d1);
  const now = Math.floor(Date.now() / 1000);

  const [existing] = await db.select({ status: orders.status }).from(orders).where(eq(orders.id, Number(orderId))).limit(1);
  if (!existing) return Response.json({ error: "Order not found" }, { status: 404 });

  await db.update(orders).set({ status, updatedAt: now }).where(eq(orders.id, Number(orderId)));

  await db.insert(orderStatusHistory).values({
    orderId: Number(orderId),
    fromStatus: existing.status,
    toStatus: status,
    changedBy: `admin:${user.id}`,
    note: note ?? null,
    createdAt: now,
  });

  return Response.json({ ok: true });
};
