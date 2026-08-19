// ─── lib/auth.ts ─────────────────────────────────────────────────────────────
// Lucia v3 auth — wired to Cloudflare D1 via Drizzle SQLite adapter.
// Because D1 is a per-request binding we expose a factory function
// `getLucia(d1)` instead of a module-level singleton.
//
// IMPORTANT: No imports from "next/headers" here.
// This file is used by both Next.js pages AND Cloudflare Pages Functions.
// Session validation reads from the raw Request object's Cookie header.
// ─────────────────────────────────────────────────────────────────────────────

import { Lucia } from "lucia";
import { DrizzleSQLiteAdapter } from "@lucia-auth/adapter-drizzle";
import { getDb } from "@/lib/db";
import { sessions, users } from "@/drizzle/schema";

// ── Lucia type augmentation ───────────────────────────────────────────────────
declare module "lucia" {
  interface Register {
    Lucia: ReturnType<typeof getLucia>;
    DatabaseUserAttributes: {
      email: string;
      firstName: string | null;
      lastName: string | null;
      phone: string | null;
      role: "customer" | "admin";
      emailVerified: boolean;
    };
  }
}

// ── Per-request Lucia factory ─────────────────────────────────────────────────
export function getLucia(d1: any) {
  const db = getDb(d1);
  const adapter = new DrizzleSQLiteAdapter(db, sessions as any, users as any);
  return new Lucia(adapter, {
    sessionCookie: {
      name: "bk_session",
      attributes: {
        secure: true,
        sameSite: "lax",
      },
    },
    getUserAttributes(attrs) {
      return {
        email: attrs.email,
        firstName: attrs.firstName,
        lastName: attrs.lastName,
        phone: attrs.phone,
        role: attrs.role,
        emailVerified: attrs.emailVerified,
      };
    },
  });
}

export type Auth = ReturnType<typeof getLucia>;

// ── Cookie parser (works in CF Workers and Next.js alike) ────────────────────
function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader.split(";").map((pair) => {
      const [k, ...rest] = pair.trim().split("=");
      return [k.trim(), decodeURIComponent(rest.join("=").trim())];
    })
  );
}

// ── Session validation helper (works in CF Pages Functions) ──────────────────
// Pass the raw Request object — reads session cookie from headers.
export async function validateSessionFromRequest(
  d1: any,
  request: Request
): Promise<{
  user: { id: string; email: string; firstName: string | null; role: "customer" | "admin" } | null;
  sessionId: string | null;
}> {
  try {
    const lucia = getLucia(d1);
    const cookies = parseCookieHeader(request.headers.get("cookie"));
    const sessionId = cookies[lucia.sessionCookieName] ?? null;
    if (!sessionId) return { user: null, sessionId: null };

    const { session, user } = await lucia.validateSession(sessionId);
    if (!session) return { user: null, sessionId: null };

    return {
      user: {
        id: String(user.id),
        email: user.email,
        firstName: user.firstName,
        role: user.role,
      },
      sessionId,
    };
  } catch {
    return { user: null, sessionId: null };
  }
}
