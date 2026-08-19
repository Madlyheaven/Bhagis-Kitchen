// ─── app/api/auth/verify/route.ts ─────────────────────────────────────────────
// GET /api/auth/verify?token=<hex>
// Validates the one-time magic link token, creates a Lucia session,
// sets the session cookie, and redirects to /account.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getLucia } from "@/lib/auth";
import { magicLinkTokens, users } from "@/drizzle/schema";
import { eq, and, isNull, gt } from "drizzle-orm";
import { cookies } from "next/headers";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") ?? "";

    if (!token || token.length !== 64) {
      return NextResponse.redirect(new URL("/login?error=invalid_token", request.url));
    }

    // ── Get D1 binding ────────────────────────────────────────────────────────
    const cfEnv = (request as any).cf ?? (process.env as any);
    const d1 = cfEnv.DB ?? (process.env as any).DB;
    if (!d1) {
      return NextResponse.redirect(new URL("/login?error=db_unavailable", request.url));
    }
    const db = getDb(d1);

    // ── Find valid, unused, unexpired token ───────────────────────────────────
    const now = Math.floor(Date.now() / 1000);
    const rows = await db
      .select()
      .from(magicLinkTokens)
      .where(
        and(
          eq(magicLinkTokens.token, token),
          isNull(magicLinkTokens.usedAt),
          gt(magicLinkTokens.expiresAt, now)
        )
      )
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.redirect(new URL("/login?error=expired_token", request.url));
    }

    const magicToken = rows[0];

    // ── Mark token as used ────────────────────────────────────────────────────
    await db
      .update(magicLinkTokens)
      .set({ usedAt: now })
      .where(eq(magicLinkTokens.id, magicToken.id));

    // ── Get user ──────────────────────────────────────────────────────────────
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.email, magicToken.email))
      .limit(1);

    if (userRows.length === 0) {
      return NextResponse.redirect(new URL("/login?error=user_not_found", request.url));
    }
    const user = userRows[0];

    // ── Mark email as verified ────────────────────────────────────────────────
    if (!user.emailVerified) {
      await db.update(users).set({ emailVerified: true, lastLoginAt: now }).where(eq(users.id, user.id));
    } else {
      await db.update(users).set({ lastLoginAt: now }).where(eq(users.id, user.id));
    }

    // ── Create Lucia session ──────────────────────────────────────────────────
    const lucia = getLucia(d1);
    const session = await lucia.createSession(String(user.id), {});
    const sessionCookie = lucia.createSessionCookie(session.id);

    // ── Set cookie ────────────────────────────────────────────────────────────
    const cookieStore = await cookies();
    cookieStore.set(
      sessionCookie.name,
      sessionCookie.value,
      sessionCookie.attributes as any
    );

    // ── Redirect to account or admin dashboard ────────────────────────────────
    const dest = user.role === "admin" ? "/dashboard" : "/account";
    return NextResponse.redirect(new URL(dest, request.url));
  } catch (err) {
    console.error("[verify]", err);
    return NextResponse.redirect(new URL("/login?error=server_error", request.url));
  }
}
