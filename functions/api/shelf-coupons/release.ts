import { z } from "zod";
import type { CheckoutDatabase } from "../../../lib/checkout-idempotency";
import { releaseFirstBuy } from "../../../lib/shelf-firstbuy";

const schema = z.object({
  orderId: z.number().int().positive(),
  reservationToken: z.string().uuid(),
});

export const onRequestPost = async (context: {
  request: Request;
  env: { DB?: CheckoutDatabase };
}) => {
  if (!context.env.DB) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }
  const parsed = schema.safeParse(await context.request.json());
  if (!parsed.success) {
    return Response.json({ error: "Invalid FIRSTBUY reservation." }, { status: 400 });
  }
  const order = await context.env.DB
    .prepare("SELECT payment_status AS paymentStatus FROM orders WHERE id = ?1 LIMIT 1")
    .bind(parsed.data.orderId)
    .first<{ paymentStatus: string }>();
  if (order && ["pending", "failed"].includes(order.paymentStatus)) {
    await releaseFirstBuy(context.env.DB, {
      orderId: parsed.data.orderId,
      token: parsed.data.reservationToken,
      reason: "Customer closed checkout before successful payment",
    });
  }
  return Response.json({ ok: true });
};
