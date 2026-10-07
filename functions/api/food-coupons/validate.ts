import { z } from "zod";
import {
  type FoodCouponDatabase,
  validateFoodRewardCoupon,
} from "../../../lib/food/reward-coupons";

const validateSchema = z.object({
  code: z.string().trim().min(1).max(32),
  subtotal: z.number().positive().max(100_000),
  phone: z.string().trim().regex(/^\d{10}$/),
});

export const onRequestPost = async (context: {
  request: Request;
  env: { DB?: FoodCouponDatabase };
}) => {
  if (!context.env.DB) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }

  const parsed = validateSchema.safeParse(await context.request.json());
  if (!parsed.success) {
    return Response.json({ error: "Enter a valid coupon code." }, { status: 400 });
  }

  const result = await validateFoodRewardCoupon(
    context.env.DB,
    parsed.data.code,
    parsed.data.subtotal,
    parsed.data.phone,
  );
  if (!result.valid) {
    return Response.json({ error: result.message }, { status: 400 });
  }

  return Response.json({
    ok: true,
    code: result.code,
    discount: result.discount,
    rewardType: result.rewardType,
    message: `Coupon applied. You save Rs.${result.discount}.`,
  });
};
