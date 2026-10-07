import { z } from "zod";
import {
  type FoodCouponDatabase,
  getFoodRewardWallet,
} from "../../../lib/food/reward-coupons";
import { verifyRewardWalletToken } from "../../../lib/food/reward-wallet-token";

const requestSchema = z.object({
  phone: z.string().trim().regex(/^\d{10}$/),
});

export const onRequestPost = async (context: {
  request: Request;
  env: { DB?: FoodCouponDatabase; ORDER_TOKEN_SECRET?: string; RAZORPAY_KEY_SECRET?: string };
}) => {
  if (!context.env.DB) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }
  const parsed = requestSchema.safeParse(await context.request.json());
  if (!parsed.success) {
    return Response.json({ error: "Enter a valid 10-digit mobile number." }, { status: 400 });
  }
  const secret = context.env.ORDER_TOKEN_SECRET ?? context.env.RAZORPAY_KEY_SECRET;
  const authorization = context.request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!secret || !(await verifyRewardWalletToken(token, parsed.data.phone, secret))) {
    return Response.json(
      { error: "Your reward wallet is private. Confirm a food order on this device to unlock it." },
      { status: 401 },
    );
  }
  const wallet = await getFoodRewardWallet(context.env.DB, parsed.data.phone);
  return Response.json({ ok: true, ...wallet });
};
