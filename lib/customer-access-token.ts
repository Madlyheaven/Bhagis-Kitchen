const encoder = new TextEncoder();
const TOKEN_LIFETIME_SECONDS = 180 * 24 * 60 * 60;

type CustomerAccessPayload = { v: 1; phone: string; exp: number };

export function normalizeCustomerPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, "").slice(-10);
  return digits.length === 10 ? `+91${digits}` : "";
}

function toBase64Url(value: string): string {
  const bytes = encoder.encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(value: string): string {
  const padded = value
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return new TextDecoder().decode(
    Uint8Array.from(binary, (character) => character.charCodeAt(0)),
  );
}

async function importKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

export async function createCustomerAccessToken(
  rawPhone: string,
  secret: string,
): Promise<string> {
  const phone = normalizeCustomerPhone(rawPhone);
  if (!phone || !secret) throw new Error("Customer access token cannot be created.");

  const payload: CustomerAccessPayload = {
    v: 1,
    phone,
    exp: Math.floor(Date.now() / 1000) + TOKEN_LIFETIME_SECONDS,
  };
  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = await crypto.subtle.sign(
    "HMAC",
    await importKey(secret),
    encoder.encode(encodedPayload),
  );
  return `${encodedPayload}.${toHex(signature)}`;
}

export async function verifyCustomerAccessToken(
  token: string,
  rawPhone: string,
  secret: string,
): Promise<boolean> {
  if (!token || !secret) return false;

  const [encodedPayload, signatureHex, extra] = token.split(".");
  if (
    !encodedPayload ||
    !signatureHex ||
    extra ||
    !/^[a-f0-9]{64}$/i.test(signatureHex)
  ) {
    return false;
  }

  try {
    const payload = JSON.parse(
      fromBase64Url(encodedPayload),
    ) as CustomerAccessPayload;
    if (
      payload.v !== 1 ||
      payload.phone !== normalizeCustomerPhone(rawPhone) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return false;
    }

    const signature = Uint8Array.from(
      signatureHex.match(/.{2}/g) ?? [],
      (hex) => Number.parseInt(hex, 16),
    );
    return crypto.subtle.verify(
      "HMAC",
      await importKey(secret),
      signature,
      encoder.encode(encodedPayload),
    );
  } catch {
    return false;
  }
}
