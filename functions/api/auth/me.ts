// functions/api/auth/me.ts
// GET /api/auth/me
// Returns the currently logged-in user or null.
// Used by the client-side auth context to hydrate session state.

import { validateSessionFromRequest } from "../../../lib/auth";

export const onRequestGet = async (context: any) => {
  const { request, env } = context;
  try {
    const d1 = env.DB;
    if (!d1) return Response.json({ user: null });

    const { user } = await validateSessionFromRequest(d1, request);
    return Response.json({ user });
  } catch {
    return Response.json({ user: null });
  }
};
