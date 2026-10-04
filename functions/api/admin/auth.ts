import { constantTimeEqual } from "../../../lib/security";

// POST /api/admin/auth
// Body: { adminId: string, adminPass: string }
// Returns: { ok: true, token: string } on success
// Secrets required (set via `wrangler secret put`):
//   ADMIN_ID   – the admin username
//   ADMIN_PASS – the admin password
//   ADMIN_TOKEN – the long-lived bearer token returned on success

export const onRequestPost = async (context: any) => {
  try {
    const body = await context.request.json();
    const { adminId, adminPass } = body ?? {};

    const expectedId = context.env.ADMIN_ID;
    const expectedPass = context.env.ADMIN_PASS;
    const token = context.env.ADMIN_TOKEN;

    if (!expectedId || !expectedPass || !token) {
      console.error("[POST /api/admin/auth] Admin secrets are not configured.");
      return Response.json({ error: "Admin login is not configured." }, { status: 503 });
    }

    if (!adminId || !adminPass) {
      return Response.json({ error: "adminId and adminPass are required." }, { status: 400 });
    }

    // Constant-time-ish comparison (good enough for a single-user internal tool)
    const idOk = constantTimeEqual(String(adminId), expectedId);
    const passOk = constantTimeEqual(String(adminPass), expectedPass);

    if (!idOk || !passOk) {
      // Add a small delay to slow brute-force attempts
      await new Promise((r) => setTimeout(r, 600));
      return Response.json({ error: "Invalid credentials." }, { status: 401 });
    }

    return Response.json({ ok: true, token });
  } catch (err) {
    console.error("[POST /api/admin/auth] Error:", err);
    return Response.json({ error: "Server error." }, { status: 500 });
  }
};
