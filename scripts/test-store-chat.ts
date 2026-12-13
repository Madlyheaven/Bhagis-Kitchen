import assert from "node:assert/strict";
import { test } from "node:test";
import type { AiOptions, AiTextGenerationInput } from "@cloudflare/workers-types";
import worker from "../worker";
import type { StoreChatReply } from "../lib/store-chat";

const origin = "https://shop.example.test";
const clientIp = "203.0.113.20";
const fallback = { label: "Contact the kitchen", href: "/contact-us" };

function chatRequest(question = "Can you send a parcel to me?", init?: RequestInit) {
  return new Request(`${origin}/api/store-chat`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": clientIp },
    body: JSON.stringify({ question, store: "shelf" }),
    ...init,
  });
}

function mockBindings({ hasLimiter = true } = {}) {
  const modelCalls: { model: string; input: AiTextGenerationInput; options?: AiOptions }[] = [];
  const limiterKeys: string[] = [];
  let databaseReads = 0;
  let modelResult: () => Promise<unknown> = async () => ({ response: { ids: ["shelfShipping"] } });
  let allowAI = async () => true;

  return {
    modelCalls,
    limiterKeys,
    get databaseReads() { return databaseReads; },
    env: {
      get DB() {
        databaseReads += 1;
        throw new Error("Chat attempted to access the database");
      },
      PUBLIC_WRITE_RATE_LIMITER: { limit: async () => ({ success: true }) },
      CHAT_AI_RATE_LIMITER: hasLimiter ? {
        limit: async ({ key }: { key: string }) => {
          limiterKeys.push(key);
          return { success: await allowAI() };
        },
      } : undefined,
      AI: {
        run: async (model: string, input: AiTextGenerationInput, options?: AiOptions) => {
          modelCalls.push({ model, input, options });
          return modelResult();
        },
      },
    },
    setModelResult(callback: typeof modelResult) { modelResult = callback; },
    setRateLimit(callback: typeof allowAI) { allowAI = callback; },
  };
}

async function ask(request: Request, env: object): Promise<StoreChatReply> {
  const response = await worker.fetch(request, env, undefined);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  return response.json() as Promise<StoreChatReply>;
}

test("common answers work without inference or database access", async () => {
  const mock = mockBindings();
  const timelines = await ask(chatRequest("What are the delivery timelines?"), mock.env);
  assert.match(timelines.text, /confirmed lunch or dinner/);
  assert.match(timelines.text, /5–7 business days after dispatch/);
  assert.deepEqual(timelines.links.map(({ href }) => href), ["/shipping-policy"]);

  const orderStatus = await ask(chatRequest("What is the status of my order?"), mock.env);
  assert.equal(orderStatus.links[0].href, "/my-orders");
  assert.match(orderStatus.text, /Find My Orders/);

  const menu = await ask(chatRequest("Can I see the menu?"), mock.env);
  assert.equal(menu.links[0].href, "/food/all");
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.limiterKeys.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("ordering replies link to the catalog or the selected product", async () => {
  const mock = mockBindings();
  const guide = await ask(chatRequest("Can I order something via the chatbot?"), mock.env);
  assert.match(guide.text, /add it to your cart and complete checkout/);
  assert.deepEqual(guide.links.map(({ href }) => href), ["/food/all", "/products"]);

  const pickle = await ask(chatRequest("I want to order Chicken Boneless Pickle"), mock.env);
  assert.equal(pickle.links[0].href, "/products/chicken-boneless-pickle");
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("chicken answers include both catalogs and mixed combos", async () => {
  const mock = mockBindings();
  const both = await ask(chatRequest("List all chicken items from both stores"), mock.env);
  assert.ok(both.links.some(({ group, href }) => group === "Pulavs & Curries" && href === "/food/starter-trio-combo"));
  assert.ok(both.links.some(({ group, href }) => group === "Shelf Collection" && href === "/products/chicken-bone-pickle"));

  const shelf = await ask(chatRequest("List all Shelf chicken pickles"), mock.env);
  assert.ok(shelf.links.length > 0);
  assert.ok(shelf.links.every(({ group }) => group === "Shelf Collection"));
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("offer replies explain both public programs and respect an explicit store", async () => {
  const mock = mockBindings();
  const both = await ask(chatRequest("Can you explain the ongoing offers in each store?"), mock.env);
  assert.match(both.text, /Three free Brown Chocolates.*₹350/);
  assert.match(both.text, /₹500 loyalty coupon after 7 delivered food orders/);
  assert.match(both.text, /FIRSTBUY.*₹399/);
  assert.match(both.text, /FLAT50 takes ₹50 off a Shelf subtotal of ₹499/);
  assert.match(both.text, /FLAT100 takes ₹100 off a Shelf subtotal of ₹999/);
  assert.deepEqual(both.links.map(({ href }) => href), ["/food/rewards", "/products"]);

  const food = await ask(chatRequest("What are the fresh food offers?"), mock.env);
  assert.deepEqual(food.links.map(({ href }) => href), ["/food/rewards"]);
  const shelf = await ask(chatRequest("What Shelf coupon can I use on my order?"), mock.env);
  assert.deepEqual(shelf.links.map(({ href }) => href), ["/products"]);
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("invalid requests are rejected before using the model", async () => {
  const mock = mockBindings();
  const cases = [
    [chatRequest(undefined, { headers: { Origin: "https://elsewhere.example.test", "Content-Type": "application/json" } }), 403],
    [chatRequest(undefined, { headers: { "Content-Type": "application/json" } }), 403],
    [new Request(`${origin}/api/store-chat`), 405],
    [chatRequest(undefined, { headers: { Origin: origin, "Content-Type": "text/plain; name=application/json" } }), 415],
    [chatRequest(undefined, { body: "{" }), 400],
    [chatRequest("x".repeat(401)), 400],
    [chatRequest("x".repeat(7_000)), 413],
    [chatRequest(undefined, { body: JSON.stringify({ question: "hello", store: "shelf", orderId: "example" }) }), 400],
  ] as const;

  for (const [request, status] of cases) {
    const response = await worker.fetch(request, mock.env, undefined);
    assert.equal(response.status, status);
  }
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("inference gets only public answer IDs and an explicitly constructed prompt", async () => {
  const mock = mockBindings();
  const request = chatRequest(undefined, {
    headers: { ...Object.fromEntries(chatRequest().headers), Cookie: "session=example-cookie" },
    body: JSON.stringify({
      question: "Can you send a parcel to me? Reach me at person@example.test.",
      previous: "I can be reached at +91 99999 88888, reference BKF-exampleref",
      store: "shelf",
      page: "/admin/orders",
    }),
  });

  const reply = await ask(request, mock.env);
  assert.equal(reply.links[0].href, "/shipping-policy");
  assert.deepEqual(mock.limiterKeys, [clientIp]);
  assert.equal(mock.modelCalls.length, 1);
  const [{ input, options }] = mock.modelCalls;
  assert.equal(input.max_tokens, 80);
  assert.ok(options?.signal);
  const serializedPrompt = JSON.stringify(input.messages);
  for (const privateValue of ["example-cookie", "person@example.test", "99999 88888", "BKF-exampleref", "/admin/orders"]) {
    assert.ok(!serializedPrompt.includes(privateValue));
  }
  assert.equal(mock.databaseReads, 0);
});

test("AI is skipped when its limiter is missing, exceeded, or unavailable", async () => {
  const withoutLimiter = mockBindings({ hasLimiter: false });
  assert.deepEqual((await ask(chatRequest(), withoutLimiter.env)).links, [fallback]);
  assert.equal(withoutLimiter.modelCalls.length, 0);

  const mock = mockBindings();
  const withoutClientIp = chatRequest(undefined, { headers: { Origin: origin, "Content-Type": "application/json" } });
  assert.deepEqual((await ask(withoutClientIp, mock.env)).links, [fallback]);
  assert.equal(mock.limiterKeys.length, 0);

  mock.setRateLimit(async () => false);
  assert.deepEqual((await ask(chatRequest(), mock.env)).links, [fallback]);

  mock.setRateLimit(async () => { throw new Error("limiter unavailable"); });
  assert.deepEqual((await ask(chatRequest(), mock.env)).links, [fallback]);
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("the public request limiter rejects bursts before the chat handler", async () => {
  const mock = mockBindings();
  mock.env.PUBLIC_WRITE_RATE_LIMITER.limit = async () => ({ success: false });
  const response = await worker.fetch(chatRequest(), mock.env, undefined);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("unapproved output and provider failures fall back to contact", async () => {
  const mock = mockBindings();
  for (const response of [
    { ids: ["/admin/orders"] },
    { ids: ["shelfShipping"], text: "Unapproved reply" },
    { ids: [] },
    "Malformed response",
  ]) {
    mock.setModelResult(async () => ({ response }));
    const reply = await ask(chatRequest(), mock.env);
    assert.deepEqual(reply.links, [fallback]);
    assert.match(reply.text, /^I can help with Bhagi/);
  }

  for (const failure of [new Error("provider quota exhausted"), new DOMException("timed out", "TimeoutError")]) {
    mock.setModelResult(async () => { throw failure; });
    assert.deepEqual((await ask(chatRequest(), mock.env)).links, [fallback]);
  }

  mock.setModelResult(async () => ({ response: JSON.stringify({ ids: ["shelfShipping"] }) }));
  assert.equal((await ask(chatRequest(), mock.env)).links[0].href, "/shipping-policy");
  assert.equal(mock.databaseReads, 0);
});
