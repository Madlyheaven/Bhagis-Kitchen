// functions/api/admin/stats.ts
// GET /api/admin/stats
// Returns order counts, customer count, and revenue totals.
// Admin only.

import { validateSessionFromRequest } from "../../../lib/auth";
import { getDb } from "../../../lib/db";
import { orders, users } from "../../../drizzle/schema";
import { eq, gte, count, sum } from "drizzle-orm";

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDb(d1);
  const todayStart = Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);
  const weekStart  = Math.floor(Date.now() / 1000) - 7 * 86400;
  const monthStart = Math.floor(Date.now() / 1000) - 30 * 86400;

  const [
    [{ total: totalOrders }],
    [{ total: pendingOrders }],
    [{ total: confirmedOrders }],
    [{ total: deliveredOrders }],
    [{ total: cancelledOrders }],
    [{ total: totalCustomers }],
    [{ revenue: revenueToday }],
    [{ revenue: revenueWeek }],
    [{ revenue: revenueMonth }],
    [{ revenue: revenueAll }],
  ] = await Promise.all([
    db.select({ total: count() }).from(orders),
    db.select({ total: count() }).from(orders).where(eq(orders.status, "pending")),
    db.select({ total: count() }).from(orders).where(eq(orders.status, "confirmed")),
    db.select({ total: count() }).from(orders).where(eq(orders.status, "delivered")),
    db.select({ total: count() }).from(orders).where(eq(orders.status, "cancelled")),
    db.select({ total: count() }).from(users).where(eq(users.role, "customer")),
    db.select({ revenue: sum(orders.total) }).from(orders).where(gte(orders.createdAt, todayStart)),
    db.select({ revenue: sum(orders.total) }).from(orders).where(gte(orders.createdAt, weekStart)),
    db.select({ revenue: sum(orders.total) }).from(orders).where(gte(orders.createdAt, monthStart)),
    db.select({ revenue: sum(orders.total) }).from(orders),
  ]);

  return Response.json({
    orders: { total: totalOrders, pending: pendingOrders, confirmed: confirmedOrders, delivered: deliveredOrders, cancelled: cancelledOrders },
    customers: { total: totalCustomers },
    revenue: { today: revenueToday ?? 0, week: revenueWeek ?? 0, month: revenueMonth ?? 0, all: revenueAll ?? 0 },
  });
};
