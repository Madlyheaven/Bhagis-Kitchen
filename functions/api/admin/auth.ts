import { z } from "zod";
import {
  adminSessionCookie,
  clearAdminSessionCookie,
  constantTimeEqual,
  createAdminSessionToken,
  isAdminRequest,
  isSameOriginMutation,
  type SecurityEnv,
} from "../../../lib/security";

const loginSchema = z.object({
  adminId: z.string().trim().min(1).max(128),
  adminPass: z.string().min(1).max(256),
});

const noStoreHeaders = { "Cache-Control": "no-store" };

type AdminAuthContext = {
  request: Request;
  env: SecurityEnv;
};

export const onRequestGet = async (context: AdminAuthContext) => {
  const authenticated = await isAdminRequest(context.request, context.env);
  return Response.json(
    { ok: authenticated, authenticated },
    { status: authenticated ? 200 : 401, headers: noStoreHeaders },
  );
};

export const onRequestPost = async (context: AdminAuthContext) => {
  try {
    if (!isSameOriginMutation(context.request)) {
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403, headers: noStoreHeaders },
      );
    }

    const expectedId = context.env.ADMIN_ID;
    const expectedPass = context.env.ADMIN_PASS;
    const sessionSecret = context.env.ADMIN_TOKEN;

    if (!expectedId || !expectedPass || !sessionSecret) {
      console.error("[POST /api/admin/auth] Admin secrets are not configured.");
      return Response.json(
        { error: "Admin login is not configured." },
        { status: 503, headers: noStoreHeaders },
      );
    }

    const parsed = loginSchema.safeParse(await context.request.json());
    if (!parsed.success) {
      return Response.json(
        { error: "Admin ID and password are required." },
        { status: 400, headers: noStoreHeaders },
      );
    }

    const idOk = constantTimeEqual(parsed.data.adminId, expectedId);
    const passOk = constantTimeEqual(parsed.data.adminPass, expectedPass);

    if (!idOk || !passOk) {
      await new Promise((resolve) => setTimeout(resolve, 600));
      return Response.json(
        { error: "Invalid credentials." },
        { status: 401, headers: noStoreHeaders },
      );
    }

    const sessionToken = await createAdminSessionToken(sessionSecret);
    return Response.json(
      { ok: true },
      {
        headers: {
          ...noStoreHeaders,
          "Set-Cookie": adminSessionCookie(sessionToken),
        },
      },
    );
  } catch (error) {
    console.error("[POST /api/admin/auth] Error:", error);
    return Response.json(
      { error: "Server error." },
      { status: 500, headers: noStoreHeaders },
    );
  }
};

export const onRequestDelete = async (context: AdminAuthContext) => {
  if (!isSameOriginMutation(context.request)) {
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers: noStoreHeaders },
    );
  }

  return Response.json(
    { ok: true },
    {
      headers: {
        ...noStoreHeaders,
        "Set-Cookie": clearAdminSessionCookie(),
      },
    },
  );
};
