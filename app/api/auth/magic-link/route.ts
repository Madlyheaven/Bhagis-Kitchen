// ─── app/api/auth/magic-link/route.ts ─────────────────────────────────────────
// POST /api/auth/magic-link
// Body: { email: string }
// Creates a one-time token in D1 and emails a login link via Resend.
// Rate limited: max 3 tokens per email per 10 minutes.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { generateToken, sendMagicLinkEmail, getBaseUrl } from "@/lib/auth-helpers";
import { magicLinkTokens, users } from "@/drizzle/schema";
import { eq, and, gt, count } from "drizzle-orm";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const email = (body?.email ?? "").toLowerCase().trim();

    // ── Basic email validation ────────────────────────────────────────────────
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    // ── Get D1 binding ────────────────────────────────────────────────────────
    const cfEnv = (request as any).cf ?? (process.env as any);
    const d1 = cfEnv.DB ?? (process.env as any).DB;
    if (!d1) {
      return NextResponse.json({ error: "Database not available." }, { status: 503 });
    }
    const db = getDb(d1);

    // ── Rate limit: max 3 tokens per email in last 10 min ────────────────────
    const tenMinAgo = Math.floor(Date.now() / 1000) - 600;
    const [{ value: recentCount }] = await db
      .select({ value: count() })
      .from(magicLinkTokens)
      .where(and(eq(magicLinkTokens.email, email), gt(magicLinkTokens.createdAt, tenMinAgo)));

    if (recentCount >= 3) {
      return NextResponse.json(
        { error: "Too many requests. Please wait a few minutes before trying again." },
        { status: 429 }
      );
    }

    // ── Upsert user (create if new) ───────────────────────────────────────────
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing.length === 0) {
      await db.insert(users).values({ email, role: "customer", emailVerified: false });
    }

    // ── Create token (15 min expiry) ──────────────────────────────────────────
    const token = generateToken();
    const expiresAt = Math.floor(Date.now() / 1000) + 15 * 60;
    await db.insert(magicLinkTokens).values({ email, token, expiresAt });

    // ── Send email ────────────────────────────────────────────────────────────
    const baseUrl = getBaseUrl(request);
    const { ok, error } = await sendMagicLinkEmail(email, token, baseUrl);
    if (!ok) {
      return NextResponse.json({ error: "Failed to send email. Please try again." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[magic-link]", err);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
