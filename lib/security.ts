const encoder = new TextEncoder();

export const ADMIN_SESSION_COOKIE = "__Host-bhagi_admin_session";
export const ADMIN_SESSION_MAX_AGE = 8 * 60 * 60;
const ADMIN_SESSION_VERSION = "v1";

export type SecurityEnv = {
  ADMIN_ID?: string;
  ADMIN_PASS?: string;
  ADMIN_TOKEN?: string;
};

export function constantTimeEqual(left: string, right: string): boolean {
  const leftBytes = encoder.encode(left);
  const rightBytes = encoder.encode(right);
  const length = Math.max(leftBytes.length, rightBytes.length);
  let difference = leftBytes.length ^ rightBytes.length;

  for (let index = 0; index < length; index += 1) {
    difference |= (leftBytes[index] ?? 0) ^ (rightBytes[index] ?? 0);
  }

  return difference === 0;
}

async function signAdminSession(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function readCookie(request: Request, name: string): string {
  const cookieHeader = request.headers.get("Cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      return part.slice(separator + 1).trim();
    }
  }
  return "";
}

export function isSameOriginMutation(request: Request): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())) {
    return true;
  }

  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get("Origin");
  if (origin) return origin === requestOrigin;

  const referer = request.headers.get("Referer");
  if (!referer) return false;

  try {
    return new URL(referer).origin === requestOrigin;
  } catch {
    return false;
  }
}

export async function createAdminSessionToken(secret: string): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE;
  const payload = `${ADMIN_SESSION_VERSION}.${expiresAt}.${crypto.randomUUID()}`;
  const signature = await signAdminSession(payload, secret);
  return `${payload}.${signature}`;
}

export async function verifyAdminSessionToken(
  token: string,
  secret: string,
): Promise<boolean> {
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== ADMIN_SESSION_VERSION) return false;

  const expiresAt = Number(parts[1]);
  const now = Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= now) return false;
  if (expiresAt > now + ADMIN_SESSION_MAX_AGE + 60) return false;

  const payload = parts.slice(0, 3).join(".");
  const expectedSignature = await signAdminSession(payload, secret);
  return constantTimeEqual(parts[3], expectedSignature);
}

export function adminSessionCookie(token: string): string {
  return `${ADMIN_SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${ADMIN_SESSION_MAX_AGE}`;
}

export function clearAdminSessionCookie(): string {
  return `${ADMIN_SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export async function isAdminRequest(
  request: Request,
  env: SecurityEnv,
): Promise<boolean> {
  const sessionSecret = env.ADMIN_TOKEN;
  if (!sessionSecret || !isSameOriginMutation(request)) return false;

  const sessionToken = readCookie(request, ADMIN_SESSION_COOKIE);
  return sessionToken
    ? verifyAdminSessionToken(sessionToken, sessionSecret)
    : false;
}

export function unauthorizedResponse(): Response {
  return Response.json({ error: "Unauthorized." }, { status: 401 });
}

export function withSecurityHeaders(
  response: Response,
  requestId: string,
  noStore = true
): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("X-Request-Id", requestId);

  if (noStore && !headers.has("Cache-Control")) {
    headers.set("Cache-Control", "no-store");
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function rejectOversizedBody(request: Request, maximumBytes: number): Response | null {
  const contentLength = request.headers.get("Content-Length");
  if (!contentLength) return null;

  const declaredBytes = Number(contentLength);
  if (!Number.isFinite(declaredBytes) || declaredBytes < 0) {
    return Response.json({ error: "Invalid Content-Length header." }, { status: 400 });
  }

  if (declaredBytes > maximumBytes) {
    return Response.json({ error: "Request body is too large." }, { status: 413 });
  }

  return null;
}

export async function bufferBodyWithinLimit(
  request: Request,
  maximumBytes: number
): Promise<Request | Response> {
  const declaredSizeError = rejectOversizedBody(request, maximumBytes);
  if (declaredSizeError) return declaredSizeError;
  if (!request.body) return request;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maximumBytes) {
        await reader.cancel("Request body is too large.");
        return Response.json({ error: "Request body is too large." }, { status: 413 });
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new Request(request, { body });
}
