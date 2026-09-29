import * as ordersIndex from "../functions/api/orders";
import * as ordersCreate from "../functions/api/orders/create";
import * as ordersVerify from "../functions/api/orders/verify";
import * as ordersId from "../functions/api/orders/[id]";
import * as ordersTrack from "../functions/api/orders/[id]/track";
import * as products from "../functions/api/products";
import * as reels from "../functions/api/reels";
import * as reviews from "../functions/api/reviews";
import * as customerStories from "../functions/api/customer-stories";
import * as adminAuth from "../functions/api/admin/auth";
import * as upload from "../functions/api/upload";
import * as users from "../functions/api/users";
import * as razorpayWebhook from "../functions/api/webhooks/razorpay";
import * as foodOrdersCreate from "../functions/api/food-orders/create";
import * as foodOrdersVerify from "../functions/api/food-orders/verify";
import * as testTelegram from "../functions/api/test-telegram";


// ── Shipping routes ───────────────────────────────────────────────────────────
import * as shippingRate from "../functions/api/shipping/rate";
import * as pincodeLookup from "../functions/api/pincode/[code]";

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

    // ── Orders ────────────────────────────────────────────────────────────────
    if (path === "/api/orders/create") return call(ordersCreate, request, env, ctx, {});
    if (path === "/api/orders/verify") return call(ordersVerify, request, env, ctx, {});
    const track = path.match(/^\/api\/orders\/([^/]+)\/track$/);
    if (track) return call(ordersTrack, request, env, ctx, { id: track[1] });
    const orderId = path.match(/^\/api\/orders\/([^/]+)$/);
    if (orderId) return call(ordersId, request, env, ctx, { id: orderId[1] });
    if (path === "/api/orders") return call(ordersIndex, request, env, ctx, {});

    // ── Food Orders (Pulavs & Curries) ────────────────────────────────────────────
    if (path === "/api/food-orders/create") return call(foodOrdersCreate, request, env, ctx, {});
    if (path === "/api/food-orders/verify") return call(foodOrdersVerify, request, env, ctx, {});

    // ── Shipping ──────────────────────────────────────────────────────────────
    if (path === "/api/shipping/rate")   return call(shippingRate, request, env, ctx, {});
    const pincode = path.match(/^\/api\/pincode\/([^/]+)$/);
    if (pincode) return call(pincodeLookup, request, env, ctx, { code: pincode[1] });

    // ── Other existing routes ─────────────────────────────────────────────────
    if (path === "/api/products")          return call(products, request, env, ctx, {});
    if (path === "/api/reels")             return call(reels, request, env, ctx, {});
    if (path === "/api/reviews")           return call(reviews, request, env, ctx, {});
    if (path === "/api/customer-stories")   return call(customerStories, request, env, ctx, {});
    if (path === "/api/admin/auth")           return call(adminAuth, request, env, ctx, {});
    if (path === "/api/upload")            return call(upload, request, env, ctx, {});
    if (path === "/api/users")             return call(users, request, env, ctx, {});
    if (path === "/api/webhooks/razorpay") return call(razorpayWebhook, request, env, ctx, {});
    if (path === "/api/test-telegram")     return call(testTelegram, request, env, ctx, {});

    // ── Static assets (Next.js export) ────────────────────────────────────────
    return env.ASSETS.fetch(request);
  },
};
