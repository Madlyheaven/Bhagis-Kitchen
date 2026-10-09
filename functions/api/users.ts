
import { z } from "zod";
import { getDb } from "../../lib/db";
import { users } from "../../drizzle/schema";

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(8),
});

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const req = context.request;
  

  const d1 = context.env.DB;
  if (!d1) {
    return Response.json({ error: "Database not available." }, { status: 503 });
  }

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      { error: "Invalid payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { email, name, phone } = parsed.data;
  const db = getDb(d1);

  // TODO: hash password, apply rate limiting, CSRF (Phase 2)
  await db.insert(users).values({
    email,
    firstName: name.split(" ")[0],
    lastName: name.split(" ").slice(1).join(" ") || "",
    phone,
  });

  return Response.json({ ok: true });
}
