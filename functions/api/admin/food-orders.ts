// GET  /api/admin/food-orders       — list Pulavs & Curries food orders, paginated
// PATCH /api/admin/food-orders?id=X — update fulfillment_status

import { getDb } from "../../../lib/db";
import { foodOrders } from "../../../drizzle/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";

const THREE_MONTHS_AGO = () =>
  Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60;

function verifyToken(request: Request, env: any): boolean {
  const auth = request.headers.get("Authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  return !!token && token === (env.ADMIN_TOKEN ?? "dev-admin-token");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequestGet = async (context: any) => {
  if (!verifyToken(context.request, context.env)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const d1 = context.env.DB;
  if (!d1) return Response.json({ error: "DB unavailable." }, { status: 503 });

  try {
    const db = getDb(d1);
    const url = new URL(context.request.url);
    const status = url.searchParams.get("status"); // "upcoming"|"done"|"cancelled"|"all"
    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1"));
    const pageSize = 20;

    const whereClauses = [
      eq(foodOrders.paymentStatus, "paid"),
      gte(foodOrders.createdAt, THREE_MONTHS_AGO()),
    ];
    if (status && status !== "all") {
      whereClauses.push(eq(foodOrders.fulfillmentStatus as any, status));
    }

    const rows = await db
      .select()
      .from(foodOrders)
      .where(and(...whereClauses))
      .orderBy(desc(foodOrders.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    const [{ total: totalCount }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(foodOrders)
      .where(and(...whereClauses));

    const result = rows.map((o) => ({
      id: o.id,
      publicOrderId: o.publicOrderId,
      customerName: o.customerName,
      customerPhone: o.customerPhone,
      slotDate: o.slotDate,
      slotMeal: o.slotMeal,
      deliveryMode: o.deliveryMode,
      deliveryLat: o.deliveryLat,
      deliveryLon: o.deliveryLon,
      deliveryFee: o.deliveryFee,
      subtotal: o.subtotal,
      total: o.total,
      paymentOption: o.paymentOption,
      paymentStatus: o.paymentStatus,
      fulfillmentStatus: (o as any).fulfillmentStatus ?? "upcoming",
      createdAt: o.createdAt,
      // Parse items JSON safely
      items: (() => {
        try {
          return JSON.parse(o.itemsJson);
        } catch {
          return [];
        }
      })(),
    }));

    return Response.json({
      ok: true,
      orders: result,
      total: totalCount,
      page,
      pageSize,
    });
  } catch (err) {
    console.error("[GET /api/admin/food-orders] Error:", err);
    return Response.json(
      { error: "Failed to fetch food orders." },
      { status: 500 },
    );
  }
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequestPatch = async (context: any) => {
  if (!verifyToken(context.request, context.env)) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const d1 = context.env.DB;
  if (!d1) return Response.json({ error: "DB unavailable." }, { status: 503 });

  try {
    const url = new URL(context.request.url);
    const id = parseInt(url.searchParams.get("id") ?? "0");
    if (!id) return Response.json({ error: "Missing id." }, { status: 400 });

    const body = await context.request.json();
    const { fulfillmentStatus } = body;
    const valid = ["upcoming", "done", "cancelled"];
    if (!valid.includes(fulfillmentStatus)) {
      return Response.json(
        { error: `Invalid status. Must be one of: ${valid.join(", ")}` },
        { status: 400 },
      );
    }

    const db = getDb(d1);
    await db
      .update(foodOrders)
      .set({ fulfillmentStatus } as any)
      .where(eq(foodOrders.id, id));

    return Response.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/admin/food-orders] Error:", err);
    return Response.json(
      { error: "Failed to update food order." },
      { status: 500 },
    );
  }
};
