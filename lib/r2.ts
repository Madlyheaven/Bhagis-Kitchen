// ─── lib/r2.ts ────────────────────────────────────────────────────────────────
// Cloudflare R2 helper — wraps @aws-sdk/client-s3 (R2 is S3-compatible).
//
// All functions require the R2 env vars set in .env:
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY,
//   R2_BUCKET_NAME, R2_PUBLIC_URL
//
// Key naming conventions used across the app:
//   products/{productId}/{filename}.webp
//   categories/{categoryId}/cover.webp
//   reels/{reelId}/video.mp4
//   reels/{reelId}/thumb.webp
//   reviews/{reviewId}/{filename}.webp
// ─────────────────────────────────────────────────────────────────────────────

import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// ── Singleton S3 client pointing at Cloudflare R2 ────────────────────────────
function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Missing R2 credentials. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env"
    );
  }

  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

const getBucketName = () => {
  const name = process.env.R2_BUCKET_NAME;
  if (!name) throw new Error("R2_BUCKET_NAME is not set in .env");
  return name;
};

// ── Public URL for a given R2 key ─────────────────────────────────────────────
export function getPublicUrl(key: string): string {
  const base = process.env.R2_PUBLIC_URL;
  if (!base) throw new Error("R2_PUBLIC_URL is not set in .env");
  // Ensure no double slashes
  return `${base.replace(/\/$/, "")}/${key}`;
}

// ── Upload a file (Buffer | Uint8Array) to R2 ─────────────────────────────────
export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array | ReadableStream,
  contentType: string,
  options?: {
    cacheControl?: string;
    metadata?: Record<string, string>;
  }
): Promise<string> {
  const client = getR2Client();
  const bucket = getBucketName();

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: options?.cacheControl ?? "public, max-age=31536000, immutable",
      Metadata: options?.metadata,
    })
  );

  return getPublicUrl(key);
}

// ── Delete an object from R2 ──────────────────────────────────────────────────
export async function deleteFromR2(key: string): Promise<void> {
  const client = getR2Client();
  const bucket = getBucketName();

  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

// ── Generate a pre-signed upload URL (for direct browser→R2 uploads) ──────────
// Expires in 15 minutes by default
export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  expiresInSeconds = 900
): Promise<string> {
  const client = getR2Client();
  const bucket = getBucketName();

  const url = await getSignedUrl(
    // @ts-expect-error AWS SDK type mismatch between S3Client and Client
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: expiresInSeconds }
  );

  return url;
}

// ── Validate file type is allowed ────────────────────────────────────────────
const ALLOWED_IMAGE_TYPES = [
  "image/webp",
  "image/jpeg",
  "image/jpg",
  "image/png",
];
const ALLOWED_VIDEO_TYPES = ["video/mp4", "video/webm"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;  // 5 MB
const MAX_VIDEO_SIZE = 500 * 1024 * 1024; // 500 MB

export function validateUpload(
  contentType: string,
  sizeBytes: number,
  kind: "image" | "video"
): { ok: true } | { ok: false; error: string } {
  if (kind === "image") {
    if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
      return { ok: false, error: `Image type "${contentType}" not allowed. Use webp, jpeg, or png.` };
    }
    if (sizeBytes > MAX_IMAGE_SIZE) {
      return { ok: false, error: "Image must be under 5 MB." };
    }
  } else {
    if (!ALLOWED_VIDEO_TYPES.includes(contentType)) {
      return { ok: false, error: `Video type "${contentType}" not allowed. Use mp4 or webm.` };
    }
    if (sizeBytes > MAX_VIDEO_SIZE) {
      return { ok: false, error: "Video must be under 500 MB." };
    }
  }
  return { ok: true };
}

// ── Build a canonical R2 key ──────────────────────────────────────────────────
export function buildR2Key(
  scope: "products" | "categories" | "reels" | "reviews",
  id: number | string,
  filename: string
): string {
  // sanitise filename — no path traversal
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${scope}/${id}/${safe}`;
}
