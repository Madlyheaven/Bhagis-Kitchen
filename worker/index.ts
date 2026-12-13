/* eslint-disable @typescript-eslint/no-explicit-any, import/no-anonymous-default-export */

import * as ordersCreate from "../functions/api/orders/create";
import * as ordersVerify from "../functions/api/orders/verify";
import * as ordersId from "../functions/api/orders/[id]";
import * as ordersTrack from "../functions/api/orders/[id]/track";
import * as products from "../functions/api/products";
import * as reels from "../functions/api/reels";
import * as customerStories from "../functions/api/customer-stories";
import * as adminAuth from "../functions/api/admin/auth";
import * as adminCoupons from "../functions/api/admin/coupons";
import * as adminOrders from "../functions/api/admin/orders";
import * as adminFoodOrders from "../functions/api/admin/food-orders";
import * as upload from "../functions/api/upload";
import * as razorpayWebhook from "../functions/api/webhooks/razorpay";
import * as foodOrdersCreate from "../functions/api/food-orders/create";
import * as foodOrdersVerify from "../functions/api/food-orders/verify";
import * as foodOrdersAvailability from "../functions/api/food-orders/availability";
import * as myOrders from "../functions/api/my-orders";
import * as foodCouponsValidate from "../functions/api/food-coupons/validate";
import * as foodCouponsRelease from "../functions/api/food-coupons/release";
import * as foodRewardsSummary from "../functions/api/food-rewards/summary";
import * as foodLocationSearch from "../functions/api/food-location/search";
import * as shelfCouponsRelease from "../functions/api/shelf-coupons/release";
import * as shelfCouponsEligibility from "../functions/api/shelf-coupons/eligibility";
import * as shelfCouponsValidate from "../functions/api/shelf-coupons/validate";
import * as testTelegram from "../functions/api/test-telegram";
import { handleStoreChat } from "../functions/api/store-chat";
import {
  cleanupStalePendingOrders,
  type PendingOrderCleanupDatabase,
} from "./pending-order-cleanup";


// ── Shipping routes ───────────────────────────────────────────────────────────
import * as shippingRate from "../functions/api/shipping/rate";
import * as pincodeLookup from "../functions/api/pincode/[code]";
import {
  bufferBodyWithinLimit,
  isAdminRequest,
  rejectOversizedBody,
  withSecurityHeaders,
} from "../lib/security";

const JSON_BODY_LIMIT = 64 * 1024;
const CHAT_BODY_LIMIT = 52 * 1024;
const WEBHOOK_BODY_LIMIT = 1024 * 1024;
const UPLOAD_BODY_LIMIT = 101 * 1024 * 1024;

type RateLimiter = {
  limit(input: { key: string }): Promise<{ success: boolean }>;
};

async function enforceRateLimit(
  request: Request,
  path: string,
  env: Record<string, RateLimiter | undefined>
): Promise<Response | null> {
  let limiter: RateLimiter | undefined;

  if (path === "/api/admin/auth" && request.method === "POST") {
    limiter = env.LOGIN_RATE_LIMITER;
  }
  else if (["/api/orders/create", "/api/orders/verify", "/api/food-orders/create", "/api/food-orders/verify"].includes(path)) {
    limiter = env.ORDER_RATE_LIMITER;
  } else if (
    request.method !== "GET" &&
    ["/api/customer-stories", "/api/upload", "/api/reels", "/api/food-coupons/validate", "/api/food-coupons/release", "/api/food-rewards/summary", "/api/my-orders", "/api/shelf-coupons/eligibility", "/api/shelf-coupons/release", "/api/shelf-coupons/validate", "/api/store-chat"].includes(path)
  ) {
    limiter = env.PUBLIC_WRITE_RATE_LIMITER;
  } else if (path === "/api/shipping/rate" || path === "/api/food-location/search" || path.startsWith("/api/pincode/")) {
    limiter = env.EXTERNAL_API_RATE_LIMITER;
  }

  if (!limiter) return null;

  const actor = request.headers.get("cf-connecting-ip") ?? "local-or-unknown";
  try {
    const { success } = await limiter.limit({ key: `${actor}:${path}` });
    if (success) return null;
  } catch (error) {
    if (path === "/api/admin/auth" && request.method === "POST") {
      console.error("[rate-limit] Admin login limiter unavailable; denying request.", error);
      return Response.json(
        { error: "Admin login is temporarily unavailable." },
        { status: 503 },
      );
    }
    console.error("[rate-limit] Binding failure; allowing request.", error);
    return null;
  }

  return Response.json(
    { error: "Too many requests. Please wait a minute and try again." },
    { status: 429, headers: { "Retry-After": "60" } }
  );
}

function pickHandler(mod: any, method: string) {
  const key = "onRequest" + method[0].toUpperCase() + method.slice(1).toLowerCase();
  return mod[key] || mod.onRequest;
}

async function call(mod: any, request: Request, env: any, ctx: any, params: Record<string, string>) {
  const handler = pickHandler(mod, request.method);
  if (!handler) return new Response("Method not allowed", { status: 405 });
  return handler({ request, env, params, data: {}, waitUntil: ctx.waitUntil.bind(ctx), next: () => new Response("Not found", { status: 404 }) });
}

export default {
  async fetch(request: Request, env: any, ctx: any): Promise<Response> {
    const path = new URL(request.url).pathname;
    const requestId = request.headers.get("cf-ray") ?? crypto.randomUUID();

    const rateLimitResponse = await enforceRateLimit(request, path, env);
    if (rateLimitResponse) return withSecurityHeaders(rateLimitResponse, requestId);

    if (path.startsWith("/api/") && ["POST", "PUT", "PATCH"].includes(request.method)) {
      if (path !== "/api/upload" && path !== "/api/webhooks/razorpay") {
        const contentType = request.headers.get("Content-Type") ?? "";
        if (!contentType.toLowerCase().includes("application/json")) {
          return withSecurityHeaders(
            Response.json({ error: "Content-Type must be application/json." }, { status: 415 }),
            requestId
          );
        }
      }
      const maximumBytes = path === "/api/upload"
        ? UPLOAD_BODY_LIMIT
        : path === "/api/webhooks/razorpay"
          ? WEBHOOK_BODY_LIMIT
          : path === "/api/store-chat" ? CHAT_BODY_LIMIT : JSON_BODY_LIMIT;
      if (path === "/api/upload") {
        const bodyError = rejectOversizedBody(request, maximumBytes);
        if (bodyError) return withSecurityHeaders(bodyError, requestId);
      } else {
        const guardedRequest = await bufferBodyWithinLimit(request, maximumBytes);
        if (guardedRequest instanceof Response) {
          return withSecurityHeaders(guardedRequest, requestId);
        }
        request = guardedRequest;
        if (path !== "/api/webhooks/razorpay") {
          try {
            await request.clone().json();
          } catch {
            return withSecurityHeaders(
              Response.json({ error: "Request body must contain valid JSON." }, { status: 400 }),
              requestId
            );
          }
        }
      }
    }

    let response: Response | null = null;

    try {

    // ── Orders ────────────────────────────────────────────────────────────────
    if (path === "/api/orders/create") response = await call(ordersCreate, request, env, ctx, {});
    else if (path === "/api/orders/verify") response = await call(ordersVerify, request, env, ctx, {});
    const track = path.match(/^\/api\/orders\/([^/]+)\/track$/);
    if (!response && track) response = await call(ordersTrack, request, env, ctx, { id: track[1] });
    const orderId = path.match(/^\/api\/orders\/([^/]+)$/);
    if (!response && orderId) response = await call(ordersId, request, env, ctx, { id: orderId[1] });

    // ── Food Orders (Pulavs & Curries) ────────────────────────────────────────────
    if (!response && path === "/api/food-orders/create") response = await call(foodOrdersCreate, request, env, ctx, {});
    else if (!response && path === "/api/food-orders/verify") response = await call(foodOrdersVerify, request, env, ctx, {});
    else if (!response && path === "/api/food-orders/availability") response = await call(foodOrdersAvailability, request, env, ctx, {});
    else if (!response && path === "/api/food-coupons/validate") response = await call(foodCouponsValidate, request, env, ctx, {});
    else if (!response && path === "/api/food-coupons/release") response = await call(foodCouponsRelease, request, env, ctx, {});
    else if (!response && path === "/api/food-rewards/summary") response = await call(foodRewardsSummary, request, env, ctx, {});
    else if (!response && path === "/api/my-orders") response = await call(myOrders, request, env, ctx, {});
    else if (!response && path === "/api/food-location/search") response = await call(foodLocationSearch, request, env, ctx, {});
    else if (!response && path === "/api/shelf-coupons/eligibility") response = await call(shelfCouponsEligibility, request, env, ctx, {});
    else if (!response && path === "/api/shelf-coupons/validate") response = await call(shelfCouponsValidate, request, env, ctx, {});
    else if (!response && path === "/api/shelf-coupons/release") response = await call(shelfCouponsRelease, request, env, ctx, {});

    // ── Shipping ──────────────────────────────────────────────────────────────
    if (!response && path === "/api/shipping/rate") response = await call(shippingRate, request, env, ctx, {});
    const pincode = path.match(/^\/api\/pincode\/([^/]+)$/);
    if (!response && pincode) response = await call(pincodeLookup, request, env, ctx, { code: pincode[1] });

    // ── Other existing routes ─────────────────────────────────────────────────
    if (!response && path === "/api/products") response = await call(products, request, env, ctx, {});
    else if (!response && path === "/api/store-chat") {
      response = await handleStoreChat(request, {
        AI: env.AI,
        CHAT_AI_RATE_LIMITER: env.CHAT_AI_RATE_LIMITER,
      });
    }
    else if (!response && path === "/api/reels") response = await call(reels, request, env, ctx, {});
    else if (!response && path === "/api/customer-stories") response = await call(customerStories, request, env, ctx, {});
    else if (!response && path === "/api/admin/auth") response = await call(adminAuth, request, env, ctx, {});
    else if (!response && path === "/api/admin/coupons") response = await call(adminCoupons, request, env, ctx, {});
    else if (!response && path === "/api/admin/orders") response = await call(adminOrders, request, env, ctx, {});
    else if (!response && path === "/api/admin/food-orders") response = await call(adminFoodOrders, request, env, ctx, {});
    else if (!response && path === "/api/upload") response = await call(upload, request, env, ctx, {});
    else if (!response && path === "/api/webhooks/razorpay") response = await call(razorpayWebhook, request, env, ctx, {});
    else if (!response && path === "/api/test-telegram") response = await call(testTelegram, request, env, ctx, {});

    if (response) return withSecurityHeaders(response, requestId);
    } catch (error) {
      console.error(`[worker] Unhandled API error (${requestId})`, error);
      if (path.startsWith("/api/")) {
        return withSecurityHeaders(
          Response.json({ error: "Internal server error.", requestId }, { status: 500 }),
          requestId
        );
      }
    }

    // ── Protected admin pages ─────────────────────────────────────────────────
    const isAdminPage =
      path === "/admin" ||
      path.startsWith("/admin/") ||
      path.startsWith("/admin.");
    const isAdminLoginPage =
      path === "/admin/login" ||
      path.startsWith("/admin/login/") ||
      path.startsWith("/admin/login.");

    if (isAdminPage && !isAdminLoginPage) {
      const authenticated = await isAdminRequest(request, env);
      if (!authenticated) {
        const loginUrl = new URL("/admin/login", request.url);
        const adminRoute = [
          "/admin/food-orders",
          "/admin/coupons",
          "/admin/orders",
          "/admin/stories",
        ].find(
          (route) =>
            path === route ||
            path.startsWith(`${route}.`) ||
            path.startsWith(`${route}/`),
        ) ?? "/admin";
        loginUrl.searchParams.set("next", adminRoute);
        return withSecurityHeaders(
          Response.redirect(loginUrl.toString(), 302),
          requestId,
        );
      }
    }

    // ── Static assets (Next.js export) ────────────────────────────────────────
    const assetResponse = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetResponse, requestId, false);
  },

  async scheduled(
    controller: { cron: string; scheduledTime: number },
    env: { DB: PendingOrderCleanupDatabase },
  ): Promise<void> {
    try {
      const summary = await cleanupStalePendingOrders(env.DB, controller.scheduledTime);
      console.log(JSON.stringify({
        event: "pending_order_cleanup_completed",
        cron: controller.cron,
        ...summary,
      }));
    } catch (error) {
      console.error(JSON.stringify({
        event: "pending_order_cleanup_failed",
        cron: controller.cron,
        scheduledTime: controller.scheduledTime,
        error: error instanceof Error ? error.message : "Unknown cleanup error",
      }));
      throw error;
    }
  },
};
