// GET  /api/admin/orders       — list shelf orders (with items), paginated
// PATCH /api/admin/orders?id=X — update fulfillment_status

/* eslint-disable @typescript-eslint/no-explicit-any */

import { getDb } from "../../../lib/db";
import { orders, orderItems } from "../../../drizzle/schema";
import { eq, desc, and, gte, inArray, sql } from "drizzle-orm";
import { isAdminRequest } from "../../../lib/security";
import { releaseFirstBuy } from "../../../lib/shelf-firstbuy";
import type { CheckoutDatabase } from "../../../lib/checkout-idempotency";

const THREE_MONTHS_AGO = () =>
  Math.floor(Date.now() / 1000) - 90 * 24 * 60 * 60;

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
    const status = url.searchParams.get("status"); // "upcoming"|"done"|"cancelled"|"all"
    const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1"));
    const pageSize = 20;

    // Build where clauses
    const whereClauses = [
      eq(orders.paymentStatus, "paid"),
      gte(orders.createdAt, THREE_MONTHS_AGO()),
    ];
    if (status && status !== "all") {
      whereClauses.push(eq(orders.fulfillmentStatus as any, status));
    }

    const [summaryRow] = await db
      .select({
        upcoming: sql<number>`coalesce(sum(case when ${orders.fulfillmentStatus} = 'upcoming' then 1 else 0 end), 0)`,
        dispatched: sql<number>`coalesce(sum(case when ${orders.fulfillmentStatus} = 'dispatched' then 1 else 0 end), 0)`,
        done: sql<number>`coalesce(sum(case when ${orders.fulfillmentStatus} = 'done' then 1 else 0 end), 0)`,
      })
      .from(orders)
      .where(
        and(
          eq(orders.paymentStatus, "paid"),
          gte(orders.createdAt, THREE_MONTHS_AGO()),
        ),
      );
    const summary = {
      upcoming: Number(summaryRow?.upcoming ?? 0),
      dispatched: Number(summaryRow?.dispatched ?? 0),
      done: Number(summaryRow?.done ?? 0),
    };

    const rows = await db
      .select()
      .from(orders)
      .where(and(...whereClauses))
      .orderBy(desc(orders.createdAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize);

    // Fetch items for each order
    const orderIds = rows.map((r) => r.id);
    let itemRows: any[] = [];
    if (orderIds.length > 0) {
      // Fetch all items for these orders in one query
      itemRows = await db
        .select()
        .from(orderItems)
        .where(inArray(orderItems.orderId, orderIds));
    }

    const itemsByOrder: Record<number, any[]> = {};
    for (const item of itemRows) {
      if (!itemsByOrder[item.orderId]) itemsByOrder[item.orderId] = [];
      itemsByOrder[item.orderId].push(item);
    }

    const result = rows.map((o) => ({
      id: o.id,
      publicOrderId: o.publicOrderId,
      customerName: `${o.customerFirstName} ${o.customerLastName}`.trim(),
      customerPhone: o.customerPhone,
      customerEmail: o.customerEmail,
      shipping: [
        o.shippingLine1,
        o.shippingLine2,
        o.shippingCity,
        o.shippingState,
        o.shippingPincode,
      ]
        .filter(Boolean)
        .join(", "),
      subtotal: o.subtotal,
      shippingFee: o.shippingFee,
      couponCode: o.couponCode,
      couponDiscount: o.couponDiscount,
      total: o.total,
      paymentStatus: o.paymentStatus,
      fulfillmentStatus: (o as any).fulfillmentStatus ?? "upcoming",
      notes: o.notes,
      createdAt: o.createdAt,
      items: (itemsByOrder[o.id] ?? []).map((i: any) => ({
        name: i.productName,
        quantity: i.quantity,
        unitPrice: i.unitPrice,
      })),
    }));

    // Total count for pagination
    const [{ total: totalCount }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(orders)
      .where(and(...whereClauses));

    return Response.json({
      ok: true,
      orders: result,
      total: totalCount,
      page,
      pageSize,
      summary,
    });
  } catch (err) {
    console.error("[GET /api/admin/orders] Error:", err);
    return Response.json({ error: "Failed to fetch orders." }, { status: 500 });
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
    const valid = ["upcoming", "dispatched", "done", "cancelled"];
    if (!valid.includes(fulfillmentStatus)) {
      return Response.json(
        { error: `Invalid status. Must be one of: ${valid.join(", ")}` },
        { status: 400 },
      );
    }

    const db = getDb(d1);
    const [current] = await db
      .select({
        fulfillmentStatus: orders.fulfillmentStatus,
        couponCode: orders.couponCode,
      })
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);
    if (!current) return Response.json({ error: "Order not found." }, { status: 404 });
    if (current.fulfillmentStatus === fulfillmentStatus) {
      return Response.json({ ok: true });
    }
    const allowedTransitions: Record<string, string[]> = {
      upcoming: ["dispatched", "done", "cancelled"],
      dispatched: ["done", "cancelled"],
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
      .update(orders)
      .set({
        fulfillmentStatus,
        updatedAt: Math.floor(Date.now() / 1000),
      } as any)
      .where(eq(orders.id, id));

    if (fulfillmentStatus === "cancelled" && current.couponCode === "FIRSTBUY") {
      await releaseFirstBuy(d1 as CheckoutDatabase, {
        orderId: id,
        reason: "Shelf order cancelled before delivery",
      });
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/admin/orders] Error:", err);
    return Response.json({ error: "Failed to update order." }, { status: 500 });
  }
};
