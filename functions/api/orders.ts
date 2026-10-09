
import { z } from "zod";

const createOrderSchema = z.object({
  cartId: z.string(),
});

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const req = context.request;
  
  const body = await req.json();
  const parsed = createOrderSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // TODO: implement order email via Resend only (no payment gateway, no shipping integration)
  return Response.json({ ok: true });
}
