// functions/api/auth/magic-link.ts
// POST /api/auth/magic-link  { email, firstName?, lastName? }
// Creates a one-time token and emails a magic link via Resend.
// For brand-new users the firstName/lastName are persisted and a welcome
// email is sent instead of the standard login-link email.

import { getDb } from "../../../lib/db";
import { generateToken, sendMagicLinkEmail, getBaseUrl } from "../../../lib/auth-helpers";
import { magicLinkTokens, users } from "../../../drizzle/schema";
import { eq, and, gt, count } from "drizzle-orm";

export const onRequestPost = async (context: any) => {
  const { request, env } = context;
  try {
    const body = await request.json().catch(() => null);
    const email = (body?.email ?? "").toLowerCase().trim();
    const firstName = (body?.firstName ?? "").trim() || null;
    const lastName  = (body?.lastName  ?? "").trim() || null;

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

    // Upsert user — persist name for new accounts only
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    const isNewUser = existing.length === 0;

    if (isNewUser) {
      await db.insert(users).values({
        email,
        firstName,
        lastName,
        role: "customer",
        emailVerified: false,
      });
    }

    // Create token (15 min expiry)
    const token = generateToken();
    const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
    await db.insert(magicLinkTokens).values({ email, token, expiresAt });

    // Send email — welcome copy for new users, login-link copy for returning
    const baseUrl = getBaseUrl(request);
    const senderFirstName = isNewUser
      ? firstName
      : (existing[0]?.firstName ?? null);

    const { ok } = await sendMagicLinkEmail(email, token, baseUrl, env, {
      isNewUser,
      firstName: senderFirstName,
    });

    if (!ok) {
      return Response.json({ error: "Failed to send email. Please try again." }, { status: 500 });
    }

    return Response.json({ ok: true, isNewUser });
  } catch (err) {
    console.error("[magic-link]", err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
};
