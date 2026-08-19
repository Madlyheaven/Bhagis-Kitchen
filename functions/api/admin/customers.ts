// functions/api/admin/customers.ts
// GET /api/admin/customers?page=<n>
// Lists all customers with their order count and total spend.
// Admin only.

import { validateSessionFromRequest } from "../../../lib/auth";
import { getDb } from "../../../lib/db";
import { users, orders } from "../../../drizzle/schema";
import { eq, desc, count, sum } from "drizzle-orm";

const PER_PAGE = 30;

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const offset = (page - 1) * PER_PAGE;

  const db = getDb(d1);

  const customers = await db
    .select()
    .from(users)
    .where(eq(users.role, "customer"))
    .orderBy(desc(users.createdAt))
    .limit(PER_PAGE)
    .offset(offset);

  // Attach order count + spend per customer
  const enriched = await Promise.all(
    customers.map(async (c) => {
      const [{ orderCount }] = await db
        .select({ orderCount: count() })
        .from(orders)
        .where(eq(orders.userId, c.id));

      const [{ totalSpend }] = await db
        .select({ totalSpend: sum(orders.total) })
        .from(orders)
        .where(eq(orders.userId, c.id));

      return {
        id: c.id,
        email: c.email,
        firstName: c.firstName,
        lastName: c.lastName,
        phone: c.phone,
        emailVerified: c.emailVerified,
        createdAt: c.createdAt,
        lastLoginAt: c.lastLoginAt,
        orderCount: orderCount ?? 0,
        totalSpend: totalSpend ?? 0,
      };
    })
  );

  return Response.json({ customers: enriched, page, perPage: PER_PAGE });
};
