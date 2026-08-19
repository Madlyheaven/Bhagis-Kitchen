// ─── app/api/admin/orders/route.ts ───────────────────────────────────────────
import { NextResponse } from "next/server";
import { validateSessionFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { orders, orderItems } from "@/drizzle/schema";
import { desc, eq } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const cfEnv = (request as any).cf ?? (process.env as any);
  const d1 = cfEnv.DB ?? (process.env as any).DB;
  if (!d1) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1);
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const db = getDb(d1);

  const query = db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100);
  const rows = status ? await db.select().from(orders).where(eq(orders.status, status)).orderBy(desc(orders.createdAt)).limit(100) : await query;

  const enriched = await Promise.all(
    rows.map(async (o) => ({
      ...o,
      items: await db.select().from(orderItems).where(eq(orderItems.orderId, o.id)),
    }))
  );

  return NextResponse.json({ orders: enriched });
}

export async function PATCH(request: Request) {
  const cfEnv = (request as any).cf ?? (process.env as any);
  const d1 = cfEnv.DB ?? (process.env as any).DB;
  if (!d1) return NextResponse.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1);
  if (!user || user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json();
  const { id, status, notes } = body;
  if (!id) return NextResponse.json({ error: "Order ID required" }, { status: 400 });

  const db = getDb(d1);
  const now = Math.floor(Date.now() / 1000);

  await db.update(orders)
    .set({ ...(status ? { status } : {}), ...(notes !== undefined ? { notes } : {}), updatedAt: now })
    .where(eq(orders.id, Number(id)));

  return NextResponse.json({ ok: true });
}
