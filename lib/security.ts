const encoder = new TextEncoder();

export type SecurityEnv = Record<string, string | undefined>;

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

export function isAdminRequest(request: Request, env: SecurityEnv): boolean {
  const configuredToken = env.ADMIN_TOKEN;
  if (!configuredToken) return false;

  const authorization = request.headers.get("Authorization") ?? "";
  const suppliedToken = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  return constantTimeEqual(suppliedToken, configuredToken);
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
