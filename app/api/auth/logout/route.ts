// ─── app/api/auth/logout/route.ts ─────────────────────────────────────────────
// POST /api/auth/logout
// Invalidates the current Lucia session and clears the session cookie.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getLucia } from "@/lib/auth";
import { cookies } from "next/headers";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const cfEnv = (request as any).cf ?? (process.env as any);
    const d1 = cfEnv.DB ?? (process.env as any).DB;
    if (!d1) {
      return NextResponse.json({ error: "Database not available." }, { status: 503 });
    }

    const lucia = getLucia(d1);
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(lucia.sessionCookieName)?.value ?? null;

    if (sessionId) {
      await lucia.invalidateSession(sessionId);
    }

    // Clear the session cookie
    const blankCookie = lucia.createBlankSessionCookie();
    cookieStore.set(blankCookie.name, blankCookie.value, blankCookie.attributes as any);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[logout]", err);
    return NextResponse.json({ error: "Logout failed." }, { status: 500 });
  }
}
