// functions/api/auth/magic-link.ts
// POST /api/auth/magic-link  { email }
// Creates a one-time token and emails a login link via Resend.

import { getDb } from "../../../lib/db";
import { generateToken, sendMagicLinkEmail, getBaseUrl } from "../../../lib/auth-helpers";
import { magicLinkTokens, users } from "../../../drizzle/schema";
import { eq, and, gt, count } from "drizzle-orm";

export const onRequestPost = async (context: any) => {
  const { request, env } = context;
  try {
    const body = await request.json().catch(() => null);
    const email = (body?.email ?? "").toLowerCase().trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    const d1 = env.DB;
    if (!d1) return Response.json({ error: "Database not available." }, { status: 503 });
    const db = getDb(d1);

    // Rate limit: max 3 tokens per email in last 10 min
    const tenMinAgo = Math.floor(Date.now() / 1000) - 600;
    const [{ value: recentCount }] = await db
      .select({ value: count() })
      .from(magicLinkTokens)
      .where(and(eq(magicLinkTokens.email, email), gt(magicLinkTokens.createdAt, tenMinAgo)));

    if (recentCount >= 3) {
      return Response.json(
        { error: "Too many requests. Please wait a few minutes before trying again." },
        { status: 429 }
      );
    }

    // Upsert user
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length === 0) {
      await db.insert(users).values({ email, role: "customer", emailVerified: false });
    }

    // Create token (15 min expiry)
    const token = generateToken();
    const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
    await db.insert(magicLinkTokens).values({ email, token, expiresAt });

    // Send email
    const baseUrl = getBaseUrl(request);
    const { ok } = await sendMagicLinkEmail(email, token, baseUrl, env);
    if (!ok) {
      return Response.json({ error: "Failed to send email. Please try again." }, { status: 500 });
    }

    return Response.json({ ok: true });
  } catch (err) {
    console.error("[magic-link]", err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
};
