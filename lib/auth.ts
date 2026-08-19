// ─── lib/auth.ts ─────────────────────────────────────────────────────────────
// Lucia v3 auth — wired to Cloudflare D1 via Drizzle SQLite adapter.
// Because D1 is a per-request binding we expose a factory function
// `getLucia(d1)` instead of a module-level singleton.
// ─────────────────────────────────────────────────────────────────────────────

import { Lucia } from "lucia";
import { DrizzleSQLiteAdapter } from "@lucia-auth/adapter-drizzle";
import { getDb } from "@/lib/db";
import { sessions, users } from "@/drizzle/schema";

// ── Lucia type augmentation ───────────────────────────────────────────────────
// Tells Lucia which custom fields our User object carries so getUserAttributes
// has proper typing.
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
        secure: process.env.NODE_ENV === "production",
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

// ── Session validation helper (use in API routes) ─────────────────────────────
import { cookies } from "next/headers";

export async function validateSessionFromRequest(d1: any): Promise<{
  user: { id: string; email: string; firstName: string | null; role: "customer" | "admin" } | null;
  sessionId: string | null;
}> {
  try {
    const lucia = getLucia(d1);
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(lucia.sessionCookieName)?.value ?? null;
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

