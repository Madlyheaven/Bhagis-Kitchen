import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { convertV4MiniflareOptions, Miniflare } from "miniflare";
import worker from "../worker/index";
import { cleanupStalePendingOrders } from "../worker/pending-order-cleanup";
import { ADMIN_SESSION_COOKIE, createAdminSessionToken } from "../lib/security";
import { getProductCouponCatalog } from "../lib/product-coupon-catalog";
import { getShelfCouponOptionId } from "../lib/shelf-product-coupon";
import { applyShippingRule } from "../lib/delhivery";

async function main() {
  const mf = new Miniflare(convertV4MiniflareOptions({
    name: "shelf-product-coupon-test",
    modules: true,
    script: "export default { fetch() { return new Response('ok') } }",
    d1Databases: { DB: "shelf-product-coupons" },
  }));
  const originalFetch = globalThis.fetch;

  try {
    const DB = await mf.getD1Database("DB");
    const migrationDir = new URL("../drizzle/migrations/", import.meta.url);
    for (const file of (await readdir(migrationDir)).filter((name) => name.endsWith(".sql")).sort()) {
      const migration = await readFile(new URL(file, migrationDir), "utf8");
      const statements = migration.replace(/^--.*$/gm, "").split(";")
        .map((statement) => statement.trim()).filter(Boolean);
      await DB.batch(statements.map((statement) => DB.prepare(statement)));
    }

    const env = {
      DB,
      ADMIN_TOKEN: "local-admin-secret",
      DELHIVERY_API_TOKEN: "local-delhivery-token",
      RAZORPAY_KEY_ID: "local-razorpay-id",
      RAZORPAY_KEY_SECRET: "local-razorpay-secret",
      RAZORPAY_WEBHOOK_SECRET: "local-webhook-secret",
    };
    const origin = "https://local.test";
    const cookie = `${ADMIN_SESSION_COOKIE}=${await createAdminSessionToken(env.ADMIN_TOKEN)}`;
    const background: Promise<unknown>[] = [];
    const ctx = { waitUntil(task: Promise<unknown>) { background.push(task); } };
    const request = (path: string, init?: RequestInit) =>
      worker.fetch(new Request(`${origin}${path}`, init), env, ctx);
    const jsonHeaders = { "Content-Type": "application/json" };
    const admin = (method: string, body?: unknown, requestOrigin = origin) =>
      request("/api/admin/coupons", {
        method,
        headers: { ...jsonHeaders, origin: requestOrigin, cookie },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    const anonymous = await request("/api/admin/coupons");
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.headers.get("Cache-Control"), "no-store");
    assert.equal((await request("/api/admin/coupons", {
      method: "POST", headers: { ...jsonHeaders, origin }, body: JSON.stringify({ optionIds: ["unknown"] }),
    })).status, 401);
    const adminRedirect = await request("/admin/coupons");
    assert.equal(adminRedirect.status, 302);
    assert.equal(new URL(adminRedirect.headers.get("Location")!).searchParams.get("next"), "/admin/coupons");

    const kunafa = getShelfCouponOptionId("dubai-kunafa-chocolate", "1 Bar");
    const pickle = getShelfCouponOptionId("chicken-bone-pickle", "250g");
    const allOptionIds = getProductCouponCatalog().flatMap((product) => product.options.map((option) => option.id));
    assert.equal(new Set(allOptionIds).size, allOptionIds.length);
    const carrierRate = 65;
    const shippingFee = applyShippingRule(carrierRate);
    async function issue(optionIds = [kunafa, pickle]) {
      const response = await admin("POST", { optionIds });
      assert.equal(response.status, 201);
      const { coupon } = await response.json();
      assert.match(coupon.code, /^GIFT-[0-9A-F]{20}$/);
      const row = await DB.prepare(
        "SELECT expires_at - valid_from AS validity FROM promotion_coupons WHERE code = ?",
      ).bind(coupon.code).first<{ validity: number }>();
      assert.equal(row?.validity, 7 * 86400);
      return coupon.code as string;
    }
    assert.equal((await admin("POST", { optionIds: ["unknown"] })).status, 400);
    assert.equal((await admin("POST", { optionIds: [] })).status, 400);
    assert.equal((await admin("POST", { optionIds: [kunafa] }, "https://other.test")).status, 401);

    let paymentsCreated = 0;
    let failGateway = false;
    let failDeliveryQuote = false;
    let capturedPayment: Record<string, unknown> = {};
    let weights: number[] = [];
    let concurrentShipping: (() => Promise<void>) | undefined;
    let beforeGatewayResponse: (() => Promise<void>) | undefined;
    globalThis.fetch = async (input, init) => {
      const address = new URL(String(input));
      if (address.pathname.includes("/invoice/charges/")) {
        if (failDeliveryQuote) return new Response("test carrier failure", { status: 503 });
        weights = [...weights, Number(address.searchParams.get("cgm"))];
        await concurrentShipping?.();
        return Response.json([{ total_amount: carrierRate }]);
      }
      if (address.hostname === "api.razorpay.com" && address.pathname === "/v1/orders") {
        if (failGateway) return new Response("test gateway failure", { status: 503 });
        await beforeGatewayResponse?.();
        const body = JSON.parse(String(init?.body));
        assert.equal(body.notes.coupon_code, "FREE_SHELF_ITEM");
        return Response.json({ id: `order_test_${++paymentsCreated}`, amount: body.amount, currency: "INR" });
      }
      if (address.pathname === "/v1/payments/pay_test") return Response.json(capturedPayment);
      if (address.pathname.includes("/api/cmu/create")) return Response.json({ success: false });
      throw new Error(`Unexpected request to ${address.hostname}${address.pathname}`);
    };

    const kunafaLine = {
      id: "kunafa",
      slug: "dubai-kunafa-chocolate",
      name: "untrusted name",
      price: 1,
      weightGrams: 1,
      quantity: 1,
      quantityLabel: "1 Bar",
    };
    const pickleLine = { ...kunafaLine, id: "pickle", slug: "chicken-bone-pickle", quantityLabel: "250g" };
    const payload = (code: string, items = [kunafaLine]) => ({
      customer: {
        firstName: "Test", lastName: "Customer", phone: "9876543210",
        addressLine1: "Test Lane", city: "Hyderabad", pincode: "500001", state: "Telangana",
      },
      items,
      couponCode: code,
      idempotencyKey: crypto.randomUUID(),
    });
    const post = (path: string, body: unknown) => request(path, {
      method: "POST", headers: jsonHeaders, body: JSON.stringify(body),
    });
    const checkout = (body: ReturnType<typeof payload>) => post("/api/orders/create", body);
    const validate = (code: string) => post("/api/shelf-coupons/validate", { code });
    const expire = (code: string) =>
      DB.prepare("UPDATE promotion_coupons SET expires_at = unixepoch() WHERE code = ?").bind(code).run();

    const singleCode = await issue([kunafa]);
    const validated = await validate(`  ${singleCode.toLowerCase()}  `);
    assert.equal(validated.status, 200);
    assert.equal(validated.headers.get("Cache-Control"), "no-store");
    assert.deepEqual((await validated.json()).offers.map((offer: { id: string }) => offer.id), [kunafa]);
    assert.equal((await post("/api/food-coupons/validate", {
      code: singleCode, phone: "9876543210", subtotal: 999,
    })).status, 400);
    assert.equal((await checkout(payload(singleCode, [{ ...kunafaLine, quantityLabel: "2 Bars" }]))).status, 400);
    assert.equal((await checkout(payload(singleCode, [pickleLine]))).status, 400);
    assert.equal((await checkout(payload(singleCode, [{ ...kunafaLine, quantity: 0 }]))).status, 400);
    assert.equal((await checkout(payload(`${singleCode},FLAT100`))).status, 400);
    assert.equal((await checkout(payload(singleCode, [{ ...kunafaLine, quantity: 1.5 }]))).status, 400);
    const single = payload(singleCode);
    const competing = payload(singleCode);
    competing.customer.phone = "9876543211";
    let arrived = 0;
    let releaseShipping!: () => void;
    const bothQuoted = new Promise<void>((resolve) => { releaseShipping = resolve; });
    concurrentShipping = async () => {
      if (++arrived === 2) releaseShipping();
      await bothQuoted;
    };
    const concurrent = await Promise.all([checkout(single), checkout(competing)]);
    concurrentShipping = undefined;
    assert.deepEqual(concurrent.map((response) => response.status).sort(), [200, 409]);
    const winningIndex = concurrent.findIndex((response) => response.ok);
    const winningPayload = [single, competing][winningIndex];
    const one = await concurrent[winningIndex].json();
    assert.equal(one.amount, shippingFee * 100);
    assert.equal(one.summary.subtotal, 299);
    assert.equal(one.summary.couponDiscount, 299);
    assert.equal(one.summary.shippingFee, shippingFee);
    assert.equal(one.summary.freeItem.quantity, 1);
    assert.equal(paymentsCreated, 1);
    assert.equal((await validate(singleCode)).status, 400);

    // Only a replay of the winning checkout can retrieve its Razorpay order.
    assert.equal((await (await checkout(winningPayload)).json()).razorpayOrderId, one.razorpayOrderId);
    assert.equal(paymentsCreated, 1);
    assert.equal((await checkout({ ...winningPayload, items: [{ ...kunafaLine, quantity: 2 }] })).status, 409);
    assert.equal((await checkout({
      ...winningPayload, customer: { ...winningPayload.customer, pincode: "500002" },
    })).status, 409);
    await expire(singleCode);
    assert.equal((await checkout(winningPayload)).status, 409, "Expired gift payment must not reopen");

    const two = await (await checkout(payload(await issue(), [{ ...kunafaLine, quantity: 2 }]))).json();
    assert.equal(two.summary.couponDiscount, 299);
    assert.equal(two.amount, (299 + shippingFee) * 100);
    assert.ok(weights.at(-1)! > weights[0]);
    const split = await (await checkout(payload(await issue([kunafa]), [
      kunafaLine, { ...kunafaLine, id: "kunafa-second-line" },
    ]))).json();
    assert.equal(split.summary.couponDiscount, 299);
    assert.equal(split.amount, two.amount);

    const mixed = await (await checkout(payload(await issue(), [kunafaLine, pickleLine]))).json();
    assert.equal(mixed.summary.couponDiscount, 289);
    assert.equal(mixed.summary.freeItem.id, pickle);
    assert.equal(mixed.amount, (299 + shippingFee) * 100);

    const threshold = await (await checkout(payload(await issue(), [
      { ...kunafaLine, quantity: 4 },
      pickleLine,
    ]))).json();
    assert.equal(threshold.summary.subtotal, 1485);
    assert.equal(threshold.summary.shippingFee, shippingFee);
    const freeShipping = await (await checkout(payload(await issue(), [{ ...kunafaLine, quantity: 6 }]))).json();
    assert.equal(freeShipping.summary.shippingFee, 0);

    const expiredCode = await issue();
    await expire(expiredCode);
    assert.equal((await validate(expiredCode)).status, 400);
    assert.equal((await checkout(payload(expiredCode))).status, 400);
    const disabledCode = await issue();
    assert.equal((await admin("PATCH", { code: disabledCode })).status, 200);
    assert.equal((await validate(disabledCode)).status, 400);
    assert.equal((await checkout(payload(disabledCode))).status, 400);
    assert.equal((await admin("PATCH", { code: singleCode })).status, 409);
    assert.equal((await admin("PATCH", { code: disabledCode }, "https://other.test")).status, 401);

    const expiresWhileCreating = payload(await issue());
    beforeGatewayResponse = async () => { await expire(expiresWhileCreating.couponCode); };
    assert.equal((await checkout(expiresWhileCreating)).status, 409);
    beforeGatewayResponse = undefined;
    assert.equal((await DB.prepare("SELECT id FROM orders WHERE idempotency_key = ?")
      .bind(expiresWhileCreating.idempotencyKey).first()), null);
    assert.equal((await DB.prepare("SELECT reservation_token AS token FROM promotion_coupons WHERE code = ?")
      .bind(expiresWhileCreating.couponCode).first<{ token: string | null }>())?.token, null);

    const retry = payload(await issue());
    failGateway = true;
    assert.equal((await checkout(retry)).status, 500);
    failGateway = false;
    assert.equal((await checkout(retry)).status, 200);

    const deliveryRetry = payload(await issue());
    failDeliveryQuote = true;
    assert.equal((await checkout(deliveryRetry)).status, 503);
    failDeliveryQuote = false;
    assert.equal((await checkout(deliveryRetry)).status, 200);

    const interrupted = payload(await issue());
    await DB.prepare(`CREATE TRIGGER reject_test_item BEFORE INSERT ON order_items
      BEGIN SELECT RAISE(ABORT, 'test write failure'); END`).run();
    assert.equal((await checkout(interrupted)).status, 500);
    await DB.prepare("DROP TRIGGER reject_test_item").run();
    assert.equal((await checkout(interrupted)).status, 200);

    await DB.prepare("UPDATE orders SET created_at = unixepoch() - 8 * 86400 WHERE id = ?")
      .bind(one.orderId).run();
    await cleanupStalePendingOrders(DB, Date.now());
    assert.equal((await DB.prepare("SELECT id FROM orders WHERE id = ?")
      .bind(one.orderId).first<{ id: number }>())?.id, one.orderId);

    const verifyBody = {
      orderId: one.orderId,
      razorpayOrderId: one.razorpayOrderId,
      razorpayPaymentId: "pay_test",
      razorpaySignature: createHmac("sha256", env.RAZORPAY_KEY_SECRET)
        .update(`${one.razorpayOrderId}|pay_test`).digest("hex"),
    };
    const confirm = (body = verifyBody) => post("/api/orders/verify", body);
    capturedPayment = {
      id: "pay_test", order_id: one.razorpayOrderId, amount: one.amount, currency: "INR",
      status: "authorized", captured: false,
    };
    assert.equal((await confirm()).status, 409);
    capturedPayment = { ...capturedPayment, status: "captured", captured: true, amount: one.amount - 100 };
    assert.equal((await confirm()).status, 409);
    capturedPayment = { ...capturedPayment, amount: one.amount };
    assert.equal((await confirm({ ...verifyBody, razorpaySignature: "invalid" })).status, 400);
    assert.equal((await confirm({ ...verifyBody, orderId: mixed.orderId })).status, 400);
    capturedPayment = { ...capturedPayment, currency: "USD" };
    assert.equal((await confirm()).status, 409);
    capturedPayment = { ...capturedPayment, currency: "INR", id: "different-payment" };
    assert.equal((await confirm()).status, 409);
    capturedPayment = { ...capturedPayment, id: "pay_test" };
    assert.deepEqual((await Promise.all([confirm(), confirm()])).map((response) => response.status), [200, 200]);
    assert.equal((await DB.prepare("SELECT COUNT(*) AS count FROM order_status_history WHERE order_id = ? AND to_status = 'confirmed'")
      .bind(one.orderId).first<{ count: number }>())?.count, 1);

    const sendWebhook = (event: string, payment: Record<string, unknown>) => {
      const body = JSON.stringify({ event, payload: { payment: { entity: payment } } });
      const signature = createHmac("sha256", env.RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex");
      return request("/api/webhooks/razorpay", {
        method: "POST", body, headers: { "x-razorpay-signature": signature },
      });
    };
    const mixedPayment = {
      id: "pay_mixed", order_id: mixed.razorpayOrderId,
      amount: mixed.amount, currency: "INR", status: "captured",
    };
    assert.equal((await sendWebhook("payment.captured", { ...mixedPayment, amount: 100 })).status, 500);
    assert.equal((await sendWebhook("payment.captured", mixedPayment)).status, 200);
    assert.equal((await sendWebhook("payment.failed", mixedPayment)).status, 200);
    assert.equal(
      (await DB.prepare("SELECT payment_status AS status FROM orders WHERE id = ?").bind(mixed.orderId).first())?.status,
      "paid",
    );
    await Promise.all(background);
    const { coupons } = await (await admin("GET")).json();
    assert.equal(coupons.find((row: { code: string }) => row.code === singleCode)?.status, "Redeemed");
    assert.equal((await validate(singleCode)).status, 400);

    console.log("Shelf gift coupon tests passed.");
  } finally {
    globalThis.fetch = originalFetch;
    await mf.dispose();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
