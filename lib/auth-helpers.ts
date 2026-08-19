// ─── lib/auth-helpers.ts ──────────────────────────────────────────────────────
// Helpers for magic-link auth flow:
//   • generateToken()   — cryptographically random 32-byte hex string
//   • sendMagicLinkEmail() — sends the login link via Resend
// ─────────────────────────────────────────────────────────────────────────────

import { Resend } from "resend";

// ── Token generation ──────────────────────────────────────────────────────────
export function generateToken(): string {
  // 32 random bytes → 64 hex chars
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// ── Send magic link email ─────────────────────────────────────────────────────
export async function sendMagicLinkEmail(
  email: string,
  token: string,
  baseUrl: string,
  env?: Record<string, string | undefined>
): Promise<{ ok: boolean; error?: string }> {
  // Works in both Next.js (process.env) and CF Workers (env object)
  const resendKey = env?.RESEND_API_KEY ?? process.env.RESEND_API_KEY;
  if (!resendKey) {
    console.warn("[auth] RESEND_API_KEY not set — skipping email, token:", token);
    console.info(`[auth] Magic link: ${baseUrl}/api/auth/verify?token=${token}`);
    return { ok: true };
  }

  const resend = new Resend(resendKey);
  const link = `${baseUrl}/api/auth/verify?token=${token}`;

  const { error } = await resend.emails.send({
    from: "Bhagi's Kitchen <no-reply@bhagiskitchen.in>",
    to: email,
    subject: "Your login link for Bhagi's Kitchen 🍽️",
    html: `
<!DOCTYPE html>
<html>
<body style="font-family:system-ui,sans-serif;background:#FFFDF7;padding:40px 20px;margin:0">
  <div style="max-width:480px;margin:0 auto;background:white;border-radius:24px;overflow:hidden;box-shadow:0 4px 24px rgba(27,67,50,0.12)">
    <div style="background:linear-gradient(135deg,#1B4332,#40916C);padding:32px 32px 24px">
      <div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:white">Bhagi's Kitchen</div>
      <div style="font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#D8F3DC;margin-top:4px">Login Link</div>
    </div>
    <div style="padding:32px">
      <p style="font-size:16px;font-weight:600;color:#1A2614;margin:0 0 8px">Hello! 👋</p>
      <p style="font-size:14px;color:#5A7059;margin:0 0 24px;line-height:1.6">
        Click the button below to log in to your Bhagi's Kitchen account. This link expires in <strong>15 minutes</strong>.
      </p>
      <a href="${link}" style="display:inline-block;background:#1B4332;color:white;font-weight:700;font-size:14px;padding:14px 32px;border-radius:100px;text-decoration:none;letter-spacing:0.04em">
        Login to My Account →
      </a>
      <p style="font-size:12px;color:#7A9580;margin:24px 0 0;line-height:1.6">
        If you didn't request this, you can safely ignore this email. Someone may have entered your email address by mistake.
      </p>
      <hr style="border:none;border-top:1px solid #E8F4EC;margin:20px 0">
      <p style="font-size:11px;color:#A0B5A4;margin:0">
        Or copy this link: <span style="color:#2D6A4F">${link}</span>
      </p>
    </div>
  </div>
</body>
</html>`,
  });

  if (error) {
    console.error("[auth] Resend error:", error);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

// ── Get base URL for magic links ──────────────────────────────────────────────
export function getBaseUrl(request: Request): string {
  const origin = process.env.NEXT_PUBLIC_BASE_URL;
  if (origin) return origin;
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}
