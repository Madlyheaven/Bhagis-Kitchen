// ─── app/api/admin/coupons/route.ts ──────────────────────────────────────────
import { NextResponse } from "next/server";
import { validateSessionFromRequest } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { coupons } from "@/drizzle/schema";
import { eq, desc } from "drizzle-orm";

export const runtime = "nodejs";

async function guard(request: Request) {
  const cfEnv = (request as any).cf ?? (process.env as any);
  const d1 = cfEnv.DB ?? (process.env as any).DB;
  if (!d1) return { error: "DB unavailable", status: 503, d1: null, db: null };
  const { user } = await validateSessionFromRequest(d1);
  if (!user || user.role !== "admin") return { error: "Forbidden", status: 403, d1: null, db: null };
  return { error: null, status: 200, d1, db: getDb(d1) };
}

export async function GET(request: Request) {
  const { error, status, db } = await guard(request);
  if (error || !db) return NextResponse.json({ error }, { status });

  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  return NextResponse.json({ coupons: rows });
}

export async function POST(request: Request) {
  const { error, status, db } = await guard(request);
  if (error || !db) return NextResponse.json({ error }, { status });

  const body = await request.json();
  const { code, description, discountType, discountValue, minOrder, maxDiscount, maxUses, expiresInDays } = body;

  if (!code || !discountType || discountValue === undefined) {
    return NextResponse.json({ error: "code, discountType and discountValue are required" }, { status: 400 });
  }

  const expiresAt = expiresInDays
    ? Math.floor(Date.now() / 1000) + Number(expiresInDays) * 86400
    : null;

  const [coupon] = await db.insert(coupons).values({
    code: String(code).toUpperCase(),
    description: description ?? null,
    discountType,
    discountValue: Number(discountValue),
    minOrder: minOrder ?? null,
    maxDiscount: maxDiscount ?? null,
    maxUses: maxUses ?? null,
    expiresAt,
    isActive: true,
  }).returning();

  return NextResponse.json({ coupon });
}

export async function PATCH(request: Request) {
  const { error, status, db } = await guard(request);
  if (error || !db) return NextResponse.json({ error }, { status });

  const body = await request.json();
  const { id, isActive } = body;
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  await db.update(coupons).set({ isActive }).where(eq(coupons.id, Number(id)));
  return NextResponse.json({ ok: true });
}
