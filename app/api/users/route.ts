import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { users } from "@/drizzle/schema";

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {

  const d1 = (req as any).cf?.env?.DB as any | undefined;
  if (!d1) {
    return NextResponse.json({ error: "Database not available." }, { status: 503 });
  }

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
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

  return NextResponse.json({ ok: true });
}
