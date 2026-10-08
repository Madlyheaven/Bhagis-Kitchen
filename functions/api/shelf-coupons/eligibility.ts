import { z } from "zod";
import type { CheckoutDatabase } from "../../../lib/checkout-idempotency";
import { checkFirstBuyEligibility } from "../../../lib/shelf-firstbuy";

const schema = z.object({
  phone: z.string().trim().regex(/^\d{10}$/),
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
    return Response.json(
      { error: "Enter a valid 10-digit mobile number." },
      { status: 400 },
    );
  }

  const result = await checkFirstBuyEligibility(
    context.env.DB,
    parsed.data.phone,
  );

  return Response.json({
    ok: true,
    eligible: result.eligible,
    message: result.message,
  });
};
