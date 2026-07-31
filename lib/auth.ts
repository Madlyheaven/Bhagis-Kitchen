// ─── lib/auth.ts ─────────────────────────────────────────────────────────────
// Auth is deferred to Phase 2.
// This stub is here so any future imports of this file don't crash the build.
// When ready, replace with @lucia-auth/adapter-drizzle SQLite adapter.

export type Auth = unknown;
export type AuthSession = unknown;
export type AuthUser = unknown;

export const lucia = null as unknown as {
  createSession: (...args: any[]) => Promise<any>;
  validateSession: (...args: any[]) => Promise<any>;
  invalidateSession: (...args: any[]) => Promise<void>;
};
