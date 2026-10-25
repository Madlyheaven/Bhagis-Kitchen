// GET  /api/admin/food-orders       — list Pulavs & Curries food orders, paginated
// PATCH /api/admin/food-orders?id=X — update fulfillment_status

/* eslint-disable @typescript-eslint/no-explicit-any */

import { getDb } from "../../../lib/db";
import { foodOrders } from "../../../drizzle/schema";
import { eq, desc, and, gte, sql } from "drizzle-orm";
import { isAdminRequest } from "../../../lib/security";
import {
  type FoodCouponDatabase,
  processFoodFulfillmentRewards,
} from "../../../lib/food/reward-coupons";

const THREE_MONTHS_AGO = () =>
  Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60;

function todayInIndia(): string {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}

function verifyToken(request: Request, env: any): Promise<boolean> {
  return isAdminRequest(request, env);
}

export const onRequestGet = async (context: any) => {
  if (!(await verifyToken(context.request, context.env))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  const d1 = context.env.DB;
  if (!d1) return Response.json({ error: "DB unavailable." }, { status: 503 });

  try {
    const db = getDb(d1);
    const url = new URL(context.request.url);
    const status = url.searchParams.get("status");
    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1"));
    const pageSize = 20;

    const whereClauses = [
      eq(foodOrders.paymentStatus, "paid"),
      gte(foodOrders.createdAt, THREE_MONTHS_AGO()),
    ];
    if (status === "today") {
      whereClauses.push(
        eq(foodOrders.slotDate, todayInIndia()),
        eq(foodOrders.fulfillmentStatus as any, "upcoming"),
      );
    } else if (status && status !== "all") {
      whereClauses.push(eq(foodOrders.fulfillmentStatus as any, status));
    }

    const today = todayInIndia();
    const [summaryRow] = await db
      .select({
        today: sql<number>`coalesce(sum(case when ${foodOrders.fulfillmentStatus} = 'upcoming' and ${foodOrders.slotDate} = ${today} then 1 else 0 end), 0)`,
        upcoming: sql<number>`coalesce(sum(case when ${foodOrders.fulfillmentStatus} = 'upcoming' then 1 else 0 end), 0)`,
        done: sql<number>`coalesce(sum(case when ${foodOrders.fulfillmentStatus} = 'done' then 1 else 0 end), 0)`,
      })
      .from(foodOrders)
      .where(
        and(
          eq(foodOrders.paymentStatus, "paid"),
          gte(foodOrders.createdAt, THREE_MONTHS_AGO()),
        ),
      );
    const summary = {
      today: Number(summaryRow?.today ?? 0),
      upcoming: Number(summaryRow?.upcoming ?? 0),
      done: Number(summaryRow?.done ?? 0),
    };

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
      discount: o.discount,
      couponCode: o.couponCode,
      earnedCouponCode: o.earnedCouponCode,
      total: o.total,
      paymentOption: o.paymentOption,
      paymentStatus: o.paymentStatus,
      overCapacity: o.overCapacity,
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
      summary,
    });
  } catch (err) {
    console.error("[GET /api/admin/food-orders] Error:", err);
    return Response.json(
      { error: "Failed to fetch food orders." },
      { status: 500 },
    );
  }
};

export const onRequestPatch = async (context: any) => {
  if (!(await verifyToken(context.request, context.env))) {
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
    const [current] = await db
      .select({ fulfillmentStatus: foodOrders.fulfillmentStatus })
      .from(foodOrders)
      .where(eq(foodOrders.id, id))
      .limit(1);
    if (!current) return Response.json({ error: "Order not found." }, { status: 404 });
    if (current.fulfillmentStatus === fulfillmentStatus) {
      return Response.json({ ok: true, rewards: { activatedCodes: [], loyaltyCodes: [], revokedCodes: [] } });
    }
    const allowedTransitions: Record<string, string[]> = {
      upcoming: ["done", "cancelled"],
      done: [],
      cancelled: [],
    };
    if (!(allowedTransitions[current.fulfillmentStatus] ?? []).includes(fulfillmentStatus)) {
      return Response.json(
        { error: `Cannot change a ${current.fulfillmentStatus} order to ${fulfillmentStatus}.` },
        { status: 409 },
      );
    }
    await db
      .update(foodOrders)
      .set({ fulfillmentStatus } as any)
      .where(eq(foodOrders.id, id));

    const rewards = ["done", "cancelled"].includes(fulfillmentStatus)
      ? await processFoodFulfillmentRewards(
          d1 as FoodCouponDatabase,
          id,
          fulfillmentStatus as "done" | "cancelled",
          "admin",
        )
      : { activatedCodes: [], loyaltyCodes: [], revokedCodes: [] };

    return Response.json({ ok: true, rewards });
  } catch (err) {
    console.error("[PATCH /api/admin/food-orders] Error:", err);
    return Response.json(
      { error: "Failed to update food order." },
      { status: 500 },
    );
  }
};
