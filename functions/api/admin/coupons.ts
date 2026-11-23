import { z } from "zod";
import { getDb } from "../../../lib/db";
import { isAdminRequest } from "../../../lib/security";
import { SHELF_PRODUCT_COUPON_CODE } from "../../../lib/shelf-product-coupon";
import {
  createShelfProductCoupon,
  disableShelfProductCoupon,
  getShelfCouponOptions,
  listShelfProductCoupons,
} from "../../../lib/shelf-product-coupon-ledger";

type CouponAdminContext = {
  request: Request;
  env: Parameters<typeof isAdminRequest>[1] & { DB?: Parameters<typeof getDb>[0] };
};

const newCouponSchema = z.object({
  optionIds: z.array(z.string().max(250)).min(1).max(500),
});
const disableSchema = z.object({ code: z.string().regex(SHELF_PRODUCT_COUPON_CODE) });

export async function onRequest({ request, env }: CouponAdminContext) {
  if (!(await isAdminRequest(request, env))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!env.DB) return Response.json({ error: "Database unavailable." }, { status: 503 });

  const db = getDb(env.DB);
  if (request.method === "GET") {
    return Response.json({ coupons: await listShelfProductCoupons(db) });
  }

  if (request.method === "POST") {
    const parsed = newCouponSchema.safeParse(await request.json().catch(() => null));
    const validIds = new Set(getShelfCouponOptions().map((option) => option.id));
    if (!parsed.success || parsed.data.optionIds.some((id) => !validIds.has(id))) {
      return Response.json({ error: "Select at least one available Shelf product option." }, { status: 400 });
    }
    const coupon = await createShelfProductCoupon(db, [...new Set(parsed.data.optionIds)]);
    return Response.json({ coupon }, { status: 201 });
  }

  if (request.method === "PATCH") {
    const parsed = disableSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid coupon." }, { status: 400 });
    const disabled = await disableShelfProductCoupon(db, parsed.data.code);
    if (!disabled) return Response.json({ error: "This code is no longer available to disable." }, { status: 409 });
    return Response.json({ ok: true });
  }

  return Response.json({ error: "Method not allowed." }, { status: 405 });
}
