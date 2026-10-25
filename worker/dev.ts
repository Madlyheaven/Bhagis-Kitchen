// Local-only entry point. Production continues to use worker/index.ts.
import worker from "./index";
import type { PlatformProxy } from "wrangler";

const devWorker = {
  fetch(request: Request, env: Env, context: Pick<PlatformProxy["ctx"], "waitUntil">): Promise<Response> {
    // Next's rewrite changes Host but supplies the browser's original host.
    // Restore it only for loopback development, preserving same-origin guards.
    const forwardedHost = request.headers.get("x-forwarded-host");
    if (forwardedHost && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(forwardedHost)) {
      const url = new URL(request.url);
      url.host = forwardedHost;
      request = new Request(url, request);
    }
    return worker.fetch(request, env, context);
  },
};

export default devWorker;
