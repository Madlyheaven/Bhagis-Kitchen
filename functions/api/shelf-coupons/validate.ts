import { z } from "zod";
import type { CheckoutDatabase } from "../../../lib/checkout-idempotency";
import { SHELF_PRODUCT_COUPON_CODE } from "../../../lib/shelf-product-coupon";
import { getAvailableShelfCoupon } from "../../../lib/shelf-product-coupon-ledger";

const schema = z.object({
  code: z.string().trim().toUpperCase().regex(SHELF_PRODUCT_COUPON_CODE),
});

export async function onRequestPost({ request, env }: {
  request: Request;
  env: { DB?: CheckoutDatabase };
}) {
  if (!env.DB) return Response.json({ error: "Database unavailable." }, { status: 503 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  const offers = parsed.success
    ? await getAvailableShelfCoupon(env.DB, parsed.data.code)
    : null;

  if (!offers?.length) {
    return Response.json({ error: "This gift code is invalid, expired or already in use." }, { status: 400 });
  }
  return Response.json({ offers }, { headers: { "Cache-Control": "no-store" } });
}
