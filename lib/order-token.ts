// ─── Order confirmation token (HMAC-SHA256) ──────────────────────────────────
// Generates and verifies unforgeable tokens that gate access to the
// /order-confirmation page and /api/orders/[id] endpoint.
//
// Token = HMAC-SHA256(orderId, ORDER_TOKEN_SECRET)
// - Stateless: no DB lookup required
// - Unforgeable: requires server-side secret
// - Order-specific: changing the id invalidates the token
//
// Required Cloudflare secret: ORDER_TOKEN_SECRET (any long random string)

const encoder = new TextEncoder();

async function importKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Generate a hex token for a given orderId using the server secret. */
export async function generateOrderToken(
  orderId: string | number,
  secret: string
): Promise<string> {
  const key = await importKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(String(orderId))
  );
  return toHex(sig);
}

/**
 * Constant-time comparison to prevent timing attacks.
 * Returns true only if the provided token is the correct HMAC for this orderId.
 */
export async function verifyOrderToken(
  orderId: string | number,
  token: string,
  secret: string
): Promise<boolean> {
  if (!token || !secret) return false;
  try {
    const expected = await generateOrderToken(orderId, secret);
    // Constant-time string comparison — prevents timing side-channel
    if (expected.length !== token.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
      diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
    }
    return diff === 0;
  } catch {
    return false;
  }
}
