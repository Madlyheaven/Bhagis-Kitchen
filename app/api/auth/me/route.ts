// ─── app/api/auth/me/route.ts ─────────────────────────────────────────────────
// GET /api/auth/me
// Returns the currently logged-in user or null.
// Used by the client-side auth context to hydrate session state.
// ─────────────────────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { validateSessionFromRequest } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const cfEnv = (request as any).cf ?? (process.env as any);
    const d1 = cfEnv.DB ?? (process.env as any).DB;
    if (!d1) {
      return NextResponse.json({ user: null });
    }

    const { user } = await validateSessionFromRequest(d1);
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json({ user: null });
  }
}
