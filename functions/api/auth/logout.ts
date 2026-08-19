// functions/api/auth/logout.ts
// POST /api/auth/logout
// Invalidates the current Lucia session and clears the session cookie.

import { getLucia } from "../../../lib/auth";

function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) return {};
  return Object.fromEntries(
    cookieHeader.split(";").map((pair) => {
      const [k, ...rest] = pair.trim().split("=");
      return [k.trim(), decodeURIComponent(rest.join("=").trim())];
    })
  );
}

export const onRequestPost = async (context: any) => {
  const { request, env } = context;
  try {
    const d1 = env.DB;
    if (!d1) return Response.json({ ok: true }); // no-op if no DB

    const lucia = getLucia(d1);
    const cookies = parseCookieHeader(request.headers.get("cookie"));
    const sessionId = cookies[lucia.sessionCookieName] ?? null;

    if (sessionId) {
      await lucia.invalidateSession(sessionId);
    }

    const blankCookie = lucia.createBlankSessionCookie();
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Set-Cookie": `${blankCookie.name}=; Path=/; HttpOnly; SameSite=Lax; Secure; Max-Age=0`,
      },
    });
  } catch (err) {
    console.error("[logout]", err);
    return Response.json({ error: "Logout failed." }, { status: 500 });
  }
};
