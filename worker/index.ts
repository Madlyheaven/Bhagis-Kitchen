import * as ordersIndex from "../functions/api/orders";
import * as ordersCreate from "../functions/api/orders/create";
import * as ordersVerify from "../functions/api/orders/verify";
import * as ordersId from "../functions/api/orders/[id]";
import * as ordersTrack from "../functions/api/orders/[id]/track";
import * as products from "../functions/api/products";
import * as reels from "../functions/api/reels";
import * as reviews from "../functions/api/reviews";
import * as upload from "../functions/api/upload";
import * as users from "../functions/api/users";
import * as razorpayWebhook from "../functions/api/webhooks/razorpay";

// ── Auth routes ───────────────────────────────────────────────────────────────
import * as authMagicLink from "../functions/api/auth/magic-link";
import * as authCheckEmail from "../functions/api/auth/check-email";
import * as authVerify from "../functions/api/auth/verify";
import * as authLogout from "../functions/api/auth/logout";
import * as authMe from "../functions/api/auth/me";
import { runCleanup } from "../functions/api/auth/cleanup";

// ── Admin routes ──────────────────────────────────────────────────────────────
import * as adminStats from "../functions/api/admin/stats";
import * as adminOrders from "../functions/api/admin/orders";
import * as adminCustomers from "../functions/api/admin/customers";
import * as adminCoupons from "../functions/api/admin/coupons";

// ── Account routes ────────────────────────────────────────────────────────────
import * as accountOrders from "../functions/api/account/orders";

// ── Shipping routes ───────────────────────────────────────────────────────────
import * as shippingRate from "../functions/api/shipping/rate";

function pickHandler(mod: any, method: string) {
  const key = "onRequest" + method[0].toUpperCase() + method.slice(1).toLowerCase();
  return mod[key] || mod.onRequest;
}

async function call(mod: any, request: Request, env: any, params: Record<string, string>) {
  const handler = pickHandler(mod, request.method);
  if (!handler) return new Response("Method not allowed", { status: 405 });
  return handler({ request, env, params, data: {}, waitUntil: () => { }, next: () => new Response("Not found", { status: 404 }) });
}

export default {
  async fetch(request: Request, env: any, ctx: any): Promise<Response> {
    const path = new URL(request.url).pathname;

    // ── Orders ────────────────────────────────────────────────────────────────
    if (path === "/api/orders/create") return call(ordersCreate, request, env, {});
    if (path === "/api/orders/verify") return call(ordersVerify, request, env, {});
    const track = path.match(/^\/api\/orders\/([^/]+)\/track$/);
    if (track) return call(ordersTrack, request, env, { id: track[1] });
    const orderId = path.match(/^\/api\/orders\/([^/]+)$/);
    if (orderId) return call(ordersId, request, env, { id: orderId[1] });
    if (path === "/api/orders") return call(ordersIndex, request, env, {});

    // ── Auth ──────────────────────────────────────────────────────────────────
    if (path === "/api/auth/magic-link")  return call(authMagicLink, request, env, {});
    if (path === "/api/auth/check-email") return call(authCheckEmail, request, env, {});
    if (path === "/api/auth/verify")      return call(authVerify, request, env, {});
    if (path === "/api/auth/logout")      return call(authLogout, request, env, {});
    if (path === "/api/auth/me")          return call(authMe, request, env, {});

    // ── Admin ─────────────────────────────────────────────────────────────────
    if (path === "/api/admin/stats")     return call(adminStats, request, env, {});
    if (path === "/api/admin/orders")    return call(adminOrders, request, env, {});
    if (path === "/api/admin/customers") return call(adminCustomers, request, env, {});
    if (path === "/api/admin/coupons")   return call(adminCoupons, request, env, {});

    // ── Account ───────────────────────────────────────────────────────────────
    if (path === "/api/account/orders")  return call(accountOrders, request, env, {});

    // ── Shipping ──────────────────────────────────────────────────────────────
    if (path === "/api/shipping/rate")   return call(shippingRate, request, env, {});

    // ── Other existing routes ─────────────────────────────────────────────────
    if (path === "/api/products")          return call(products, request, env, {});
    if (path === "/api/reels")             return call(reels, request, env, {});
    if (path === "/api/reviews")           return call(reviews, request, env, {});
    if (path === "/api/upload")            return call(upload, request, env, {});
    if (path === "/api/users")             return call(users, request, env, {});
    if (path === "/api/webhooks/razorpay") return call(razorpayWebhook, request, env, {});

    // ── Static assets (Next.js export) ────────────────────────────────────────
    return env.ASSETS.fetch(request);
  },

  // ── Cron Trigger: daily at 03:00 UTC ─────────────────────────────────────
  // Deletes customer accounts inactive for more than 180 days.
  async scheduled(_event: any, env: any, _ctx: any) {
    if (!env.DB) {
      console.error("[scheduled] DB binding missing — skipping cleanup.");
      return;
    }
    await runCleanup(env.DB);
  },
};
