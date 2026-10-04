import { z } from "zod";
import {
  type FoodCouponDatabase,
  releaseFoodCouponReservation,
} from "../../../lib/food/reward-coupons";

const releaseSchema = z.object({
  orderId: z.number().int().positive(),
  reservationToken: z.string().uuid(),
});

export const onRequestPost = async (context: {
  request: Request;
  env: { DB?: FoodCouponDatabase };
}) => {
  if (!context.env.DB) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }

  const parsed = releaseSchema.safeParse(await context.request.json());
  if (!parsed.success) {
    return Response.json({ error: "Invalid coupon reservation." }, { status: 400 });
  }

  const order = await context.env.DB
    .prepare("SELECT payment_status AS paymentStatus FROM food_orders WHERE id = ?1 LIMIT 1")
    .bind(parsed.data.orderId)
    .first<{ paymentStatus: string }>();

  if (order && ["pending", "failed"].includes(order.paymentStatus)) {
    await releaseFoodCouponReservation(
      context.env.DB,
      parsed.data.reservationToken,
      parsed.data.orderId,
    );
  }

  return Response.json({ ok: true });
};
