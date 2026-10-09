// ─── lib/r2.ts ─────────────────────────────────────────────────────────────────
// Cloudflare R2 helpers for Bhagi's Kitchen media storage.
//
// R2 is used for:
//   • Product images     →  products/<id>/<filename>
//   • Category images    →  categories/<id>/<filename>
//   • Reel videos        →  reels/<id>/<filename>
//   • Review photos      →  reviews/<id>/<filename>
//
// Env vars required (set in Cloudflare dashboard + .env.local):
//   R2_ACCOUNT_ID       — Cloudflare account ID
//   R2_ACCESS_KEY_ID    — R2 access key
//   R2_SECRET_ACCESS_KEY — R2 secret key
//   R2_BUCKET_NAME      — e.g. "bhagis-kitchen-media"
//   R2_PUBLIC_URL       — Public CDN URL, e.g. "https://pub-xxx.r2.dev"
// ─────────────────────────────────────────────────────────────────────────────

const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100 MB

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

type R2Environment = {
  R2_ACCOUNT_ID?: string;
  R2_ACCESS_KEY_ID?: string;
  R2_SECRET_ACCESS_KEY?: string;
  R2_BUCKET_NAME?: string;
  R2_PUBLIC_URL?: string;
};

// ── Public URL helper ─────────────────────────────────────────────────────────
/**
 * Returns the public CDN URL for a given R2 key.
 * Example: "products/1/hero.webp" → "https://pub-xxx.r2.dev/products/1/hero.webp"
 */
export function getPublicUrl(
  key: string,
  env?: R2Environment,
): string {
  const base = env?.R2_PUBLIC_URL ?? process.env.R2_PUBLIC_URL ?? "";
  if (!base) {
    console.warn("[r2] R2_PUBLIC_URL not set — returning relative key");
    return `/${key}`;
  }
  return `${base.replace(/\/$/, "")}/${key}`;
}

// ── Validation ────────────────────────────────────────────────────────────────
export function validateUpload(
  mimeType: string,
  size: number,
  kind: "image" | "video"
): { ok: boolean; error?: string } {
  if (kind === "image") {
    if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) {
      return { ok: false, error: `Invalid image type: ${mimeType}. Allowed: JPEG, PNG, WebP, GIF, AVIF.` };
    }
    if (size > MAX_IMAGE_SIZE) {
      return { ok: false, error: `Image too large (max 10 MB). Got ${(size / 1024 / 1024).toFixed(1)} MB.` };
    }
  } else {
    if (!ALLOWED_VIDEO_TYPES.includes(mimeType)) {
      return { ok: false, error: `Invalid video type: ${mimeType}. Allowed: MP4, WebM, MOV.` };
    }
    if (size > MAX_VIDEO_SIZE) {
      return { ok: false, error: `Video too large (max 100 MB). Got ${(size / 1024 / 1024).toFixed(1)} MB.` };
    }
  }
  return { ok: true };
}

// ── Key builder ───────────────────────────────────────────────────────────────
/**
 * Builds a clean, unique R2 storage key from scope + entity ID + filename.
 * Example: buildR2Key("products", "42", "photo.jpg") → "products/42/1720000000000-photo.jpg"
 */
export function buildR2Key(
  scope: "products" | "categories" | "reels" | "reviews",
  id: string,
  originalFilename: string
): string {
  // Sanitise filename: lowercase, strip unsafe chars, keep extension
  const ext = originalFilename.split(".").pop()?.toLowerCase() ?? "bin";
  const safe = originalFilename
    .replace(/\.[^.]+$/, "") // strip extension
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
  return `${scope}/${id}/${Date.now()}-${safe}.${ext}`;
}

// ── Upload to R2 via S3-compatible API ────────────────────────────────────────
/**
 * Uploads a file buffer to R2 using the S3-compatible API (AWS Signature v4).
 * Returns the public CDN URL.
 *
 * Uses: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME
 */
export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array,
  contentType: string,
  env?: R2Environment,
): Promise<string> {
  const accountId = env?.R2_ACCOUNT_ID ?? process.env.R2_ACCOUNT_ID ?? "";
  const accessKeyId = env?.R2_ACCESS_KEY_ID ?? process.env.R2_ACCESS_KEY_ID ?? "";
  const secretKey = env?.R2_SECRET_ACCESS_KEY ?? process.env.R2_SECRET_ACCESS_KEY ?? "";
  const bucket = env?.R2_BUCKET_NAME ?? process.env.R2_BUCKET_NAME ?? "bhagis-kitchen-media";

  if (!accountId || !accessKeyId || !secretKey) {
    throw new Error("R2 credentials not configured (R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY)");
  }

  const endpoint = `https://${accountId}.r2.cloudflarestorage.com`;
  const url = `${endpoint}/${bucket}/${key}`;

  // Build AWS Signature v4 for R2
  const now = new Date();
  const dateStamp = now.toISOString().slice(0, 10).replace(/-/g, ""); // YYYYMMDD
  const amzDate = now.toISOString().replace(/[:-]/g, "").slice(0, 15) + "Z"; // YYYYMMDDTHHmmssZ
  const region = "auto";
  const service = "s3";

  const requestBody = Uint8Array.from(body).buffer;
  const bodyHash = await sha256Hex(new Uint8Array(requestBody));


  const headers: Record<string, string> = {
    "Content-Type": contentType,
    "Host": `${accountId}.r2.cloudflarestorage.com`,
    "x-amz-content-sha256": bodyHash,
    "x-amz-date": amzDate,
  };

  // Canonical request
  const signedHeaders = Object.keys(headers).sort().join(";").toLowerCase();
  const canonicalHeaders = Object.entries(headers)
    .sort(([a], [b]) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map(([k, v]) => `${k.toLowerCase()}:${v.trim()}`)
    .join("\n") + "\n";

  const canonicalRequest = [
    "PUT",
    `/${bucket}/${key}`,
    "",
    canonicalHeaders,
    signedHeaders,
    bodyHash,
  ].join("\n");

  // String to sign
  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    await sha256Hex(new TextEncoder().encode(canonicalRequest)),
  ].join("\n");

  // Signing key — chain of HMAC operations, each producing a raw ArrayBuffer
  const dk1 = await hmacRaw(new TextEncoder().encode(`AWS4${secretKey}`), dateStamp);
  const dk2 = await hmacRaw(dk1, region);
  const dk3 = await hmacRaw(dk2, service);
  const signingKeyBuf = await hmacRaw(dk3, "aws4_request");

  const signature = await hmacHex(signingKeyBuf, stringToSign);


  const authHeader = [
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}`,
    `SignedHeaders=${signedHeaders}`,
    `Signature=${signature}`,
  ].join(", ");

  const res = await fetch(url, {
    method: "PUT",
    headers: { ...headers, Authorization: authHeader },
    body: requestBody,
    signal: AbortSignal.timeout(20_000),

  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`R2 upload failed (${res.status}): ${text}`);
  }

  return getPublicUrl(key, env);
}

// ── Crypto helpers ────────────────────────────────────────────────────────────
async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const input =
    typeof data === "string"
      ? new TextEncoder().encode(data).buffer
      : Uint8Array.from(data).buffer;
  const buf = await crypto.subtle.digest("SHA-256", input);
  return bufToHex(buf as ArrayBuffer);
}


/** Returns raw HMAC-SHA256 signature bytes as ArrayBuffer */
async function hmacRaw(keyMaterial: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const rawKey =
    keyMaterial instanceof ArrayBuffer
      ? keyMaterial
      : Uint8Array.from(keyMaterial).buffer;
  const k = await crypto.subtle.importKey(
    "raw", rawKey, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  return crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data)) as Promise<ArrayBuffer>;

}

/** Returns hex string of HMAC-SHA256 using a raw key buffer */
async function hmacHex(keyMaterial: ArrayBuffer, data: string): Promise<string> {
  const buf = await hmacRaw(keyMaterial, data);
  return bufToHex(buf);
}


function bufToHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
