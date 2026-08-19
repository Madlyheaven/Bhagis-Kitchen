// functions/api/admin/coupons.ts
// GET  /api/admin/coupons            — list all coupon codes
// POST /api/admin/coupons  { code, description, discountType, discountValue, minOrder, maxUses, expiresAt }
// DELETE /api/admin/coupons?code=<code>
// Admin only.

import { validateSessionFromRequest } from "../../../lib/auth";
import { getDb } from "../../../lib/db";
import { coupons } from "../../../drizzle/schema";
import { eq } from "drizzle-orm";

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const db = getDb(d1);
  const all = await db.select().from(coupons).orderBy(coupons.createdAt);
  return Response.json({ coupons: all });
};

export const onRequestPost = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = await request.json().catch(() => null);
  if (!body?.code || !body?.discountType || body?.discountValue == null) {
    return Response.json({ error: "code, discountType and discountValue are required" }, { status: 400 });
  }

  const db = getDb(d1);
  const now = Math.floor(Date.now() / 1000);

  await db.insert(coupons).values({
    code: String(body.code).toUpperCase().trim(),
    description: body.description ?? null,
    discountType: body.discountType,
    discountValue: Number(body.discountValue),
    minOrder: body.minOrder ? Number(body.minOrder) : null,
    maxUses: body.maxUses ? Number(body.maxUses) : null,
    usedCount: 0,
    isActive: true,
    expiresAt: body.expiresAt ? Number(body.expiresAt) : null,
    createdAt: now,
    updatedAt: now,
  });

  return Response.json({ ok: true });
};

export const onRequestDelete = async (context: any) => {
  const { request, env } = context;
  const d1 = env.DB;
  if (!d1) return Response.json({ error: "DB unavailable" }, { status: 503 });

  const { user } = await validateSessionFromRequest(d1, request);
  if (!user || user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) return Response.json({ error: "code is required" }, { status: 400 });

  const db = getDb(d1);
  await db.delete(coupons).where(eq(coupons.code, code.toUpperCase()));
  return Response.json({ ok: true });
};
