import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/drizzle/schema";

const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payload", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { email, name, phone } = parsed.data;

  // TODO: hash password, apply Arcjet, rate limiting, CSRF
  await db.insert(users).values({
    email,
    name,
    phone,
  });

  return NextResponse.json({ ok: true });
}

