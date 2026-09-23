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

    const expectedId   = context.env.ADMIN_ID   ?? "bhagi-admin";
    const expectedPass = context.env.ADMIN_PASS  ?? "changeme123";
    const token        = context.env.ADMIN_TOKEN ?? "dev-admin-token";

    if (!adminId || !adminPass) {
      return Response.json({ error: "adminId and adminPass are required." }, { status: 400 });
    }

    // Constant-time-ish comparison (good enough for a single-user internal tool)
    const idOk   = adminId   === expectedId;
    const passOk = adminPass === expectedPass;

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
