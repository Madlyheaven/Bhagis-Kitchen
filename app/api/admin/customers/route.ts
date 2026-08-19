// ─── app/api/admin/customers/route.ts ────────────────────────────────────────
import { NextResponse } from "next/server";
import { validateSessionFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users, orders } from "@/drizzle/schema";
import { eq, count, sum, desc } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cfEnv = (request as any).cf ?? (process.env as any);
  const d1 = cfEnv.DB ?? (process.env as any).DB;
  if (!d1) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1);
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb(d1);

  const customerList = await db
    .select()
    .from(users)
    .where(eq(users.role, "customer"))
    .orderBy(desc(users.createdAt))
    .limit(200);

  const enriched = await Promise.all(
    customerList.map(async (c) => {
      const [{ orderCount }] = await db.select({ orderCount: count() }).from(orders).where(eq(orders.userId, c.id));
      const [{ totalSpend }] = await db.select({ totalSpend: sum(orders.total) }).from(orders).where(eq(orders.userId, c.id));
      return { ...c, orderCount, totalSpend: totalSpend ?? 0 };
    })
  );

  return NextResponse.json({ customers: enriched });
}
