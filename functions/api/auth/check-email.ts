// functions/api/auth/check-email.ts
// GET /api/auth/check-email?email=<address>
// Returns { exists: boolean, firstName?: string }
// Used by the login page to branch between sign-in and sign-up UI.
// Intentionally exposes only firstName — no id, role, or email echoed back.

import { getDb } from "../../../lib/db";
import { users } from "../../../drizzle/schema";
import { eq } from "drizzle-orm";

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  try {
    const { searchParams } = new URL(request.url);
    const email = (searchParams.get("email") ?? "").toLowerCase().trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Invalid email address." }, { status: 400 });
    }

    const d1 = env.DB;
    if (!d1) return Response.json({ error: "Database not available." }, { status: 503 });
    const db = getDb(d1);

    const rows = await db
      .select({ firstName: users.firstName })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (rows.length === 0) {
      return Response.json({ exists: false });
    }

    return Response.json({ exists: true, firstName: rows[0].firstName ?? undefined });
  } catch (err) {
    console.error("[check-email]", err);
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
};
