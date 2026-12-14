import assert from "node:assert/strict";
import { test } from "node:test";
import type { AiOptions, ChatCompletionsInput } from "@cloudflare/workers-types";
import worker from "../worker";
import { boundedChatHistory, CHAT_COPY, CHAT_HISTORY_LIMIT, type StoreChatReply } from "../lib/store-chat";

const origin = "https://shop.example.test";
const clientIp = "203.0.113.20";
const fallback = { label: "Contact the kitchen", href: "/contact-us" };
const mockCompletion = (output: unknown) => ({ choices: [{ message: { content: JSON.stringify(output) } }] });

function chatRequest(question = "Can you send a parcel to me?", init?: RequestInit) {
  return new Request(`${origin}/api/store-chat`, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json", "CF-Connecting-IP": clientIp },
    body: JSON.stringify({ question, store: "shelf" }),
    ...init,
  });
}

function mockBindings({ hasLimiter = true } = {}) {
  const modelCalls: { model: string; input: ChatCompletionsInput; options?: AiOptions }[] = [];
  const limiterKeys: string[] = [];
  let databaseReads = 0;
  let modelResult: () => Promise<unknown> = async () => mockCompletion({ mode: "answer", text: "Our Shelf goodies can travel! Check your pincode at checkout.", ids: ["shelfShipping"] });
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
        run: async (model: string, input: ChatCompletionsInput, options?: AiOptions) => {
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

test("known store facts remain usable when AI is unavailable", async () => {
  const mock = mockBindings({ hasLimiter: false });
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
  const mock = mockBindings({ hasLimiter: false });
  const guide = await ask(chatRequest("Can I order something via the chatbot?"), mock.env);
  assert.match(guide.text, /add it to your cart and complete checkout/);
  assert.deepEqual(guide.links.map(({ href }) => href), ["/food/all", "/products"]);

  const pickle = await ask(chatRequest("I want to order Chicken Boneless Pickle"), mock.env);
  assert.equal(pickle.links[0].href, "/products/chicken-boneless-pickle");
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("chicken answers include both catalogs and mixed combos", async () => {
  const mock = mockBindings({ hasLimiter: false });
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
  const mock = mockBindings({ hasLimiter: false });
  const both = await ask(chatRequest("Can you explain the ongoing offers in each store?"), mock.env);
  assert.match(both.text, /3 free Brown Chocolates.*₹350/);
  assert.match(both.text, /₹500 loyalty coupon after 7 qualifying deliveries/);
  assert.match(both.text, /FIRSTBUY.*₹399/);
  assert.match(both.text, /FLAT50: ₹50 off ₹499\+/);
  assert.match(both.text, /FLAT100: ₹100 off ₹999\+/);
  assert.deepEqual(both.links.map(({ href }) => href), ["/food/rewards", "/products"]);

  const food = await ask(chatRequest("What are the fresh food offers?"), mock.env);
  assert.deepEqual(food.links.map(({ href }) => href), ["/food/rewards"]);
  const shelf = await ask(chatRequest("What Shelf coupon can I use on my order?"), mock.env);
  assert.deepEqual(shelf.links.map(({ href }) => href), ["/products"]);
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("unanswered bestseller, current offer, and refund questions get public guidance", async () => {
  const mock = mockBindings();
  mock.setModelResult(async () => mockCompletion({ mode: "unknown", text: "", ids: [] }));

  const favourites = await ask(chatRequest("which is your best seller?"), mock.env);
  assert.match(favourites.text, /signature taste and plenty of rich flavour/);
  assert.equal(favourites.links[0].href, "/food/all");

  const offers = await ask(chatRequest("what are the current offers"), mock.env);
  assert.match(offers.text, /₹350/);
  assert.match(offers.text, /FIRSTBUY.*₹399/);
  assert.deepEqual(offers.links.map(({ href }) => href), ["/food/rewards", "/products"]);

  const refund = await ask(chatRequest("you guys provide refund?"), mock.env);
  assert.match(refund.text, /we’ll refund the affected food once we verify the damage/);
  assert.match(refund.text, /refuse the parcel before accepting it and contact us promptly/);
  assert.deepEqual(refund.links.map(({ href }) => href), ["/refund-policy", "/contact-us"]);
  assert.match(String(mock.modelCalls[2].input.messages[0].content), /Other approved refunds are initiated within 7 business days/);
  assert.equal(mock.modelCalls.length, 3);
  assert.equal(mock.databaseReads, 0);

  const answer = "Yes, a missing paid item can qualify after we check what happened.";
  mock.setModelResult(async () => mockCompletion({ mode: "answer", text: answer, ids: ["refunds"] }));
  assert.equal((await ask(chatRequest("you guys provide refund?"), mock.env)).text, answer);
});

test("transport damage guidance covers pickup, refused delivery and accepted parcels", async () => {
  const mock = mockBindings();
  mock.setModelResult(async () => mockCompletion({ mode: "unknown", text: "", ids: [] }));

  const pickup = await ask(chatRequest("What if the food spilled on the way to my pickup point?"), mock.env);
  assert.match(pickup.text, /self-pickup point.*refund the affected food/);

  const delivery = await ask(chatRequest("What if the parcel arrives leaking?"), mock.env);
  assert.match(delivery.text, /rider or courier.*refuse the parcel before accepting it/);
  assert.match(delivery.text, /once we verify the damage and refusal/);

  const accepted = await ask(chatRequest("I accepted the parcel and found a broken seal."), mock.env);
  assert.match(accepted.text, /Already accepted it\? Let us know promptly so we can review it/);
  assert.deepEqual(accepted.links.map(({ href }) => href), ["/refund-policy", "/contact-us"]);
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
    [chatRequest("x".repeat(54_000)), 413],
    [chatRequest(undefined, { body: JSON.stringify({ question: "hello", store: "shelf", history: Array(CHAT_HISTORY_LIMIT + 1).fill({ question: "hello", answer: "hi" }) }) }), 400],
    [chatRequest(undefined, { body: JSON.stringify({ question: "hello", store: "shelf", orderId: "example" }) }), 400],
  ] as const;

  for (const [request, status] of cases) {
    const response = await worker.fetch(request, mock.env, undefined);
    assert.equal(response.status, status);
  }
  assert.equal(mock.modelCalls.length, 0);
  assert.equal(mock.databaseReads, 0);
});

test("AI composes even recognized answers and sees earlier questions and replies", async () => {
  const mock = mockBindings();
  const previousTurns = [
    { question: "I live in Delhi", answer: "Shelf orders can travel to serviceable pincodes in Delhi.", sources: ["shelfShipping"] },
    { question: "Can you deliver here?", answer: "Fresh meals stay local to Hyderabad. Shelf pickles, on the other hand, can travel.", sources: ["foodDelivery", "shelfCatalog"] },
  ];
  const answer = "Delhi’s on the Shelf team! Try our chicken pickles, sweets or chocolates. Checkout will confirm your pincode.";
  mock.setModelResult(async () => mockCompletion({ mode: "answer", text: answer, ids: ["shelfCatalog"] }));
  const reply = await ask(chatRequest(undefined, { body: JSON.stringify({
    question: "What items can be delivered here?", store: "food", language: "en", history: previousTurns,
  }) }), mock.env);
  assert.equal(reply.text, answer);
  assert.equal(reply.links[0].href, "/products");
  const [{ input, model }] = mock.modelCalls;
  assert.match(model, /gemma-4/);
  assert.match(String(input.messages[0].content), /Fresh meals are|Fresh meals are available/i);
  assert.deepEqual(JSON.parse(String(input.messages[1].content)).history, previousTurns);
  assert.equal(mock.databaseReads, 0);
});

test("inference gets public facts, with private fields removed across the thread", async () => {
  const mock = mockBindings();
  const request = chatRequest(undefined, {
    headers: { ...Object.fromEntries(chatRequest().headers), Cookie: "session=example-cookie" },
    body: JSON.stringify({
      question: "Can you send a parcel to me? Reach me at person@example.test.",
      history: [{ question: "I can be reached at +91 99999 88888", answer: "Please check reference BKF-exampleref.", sources: ["/admin/orders"] }],
      store: "shelf",
      page: "/admin/orders",
    }),
  });

  const reply = await ask(request, mock.env);
  assert.equal(reply.links[0].href, "/shipping-policy");
  assert.deepEqual(mock.limiterKeys, [clientIp]);
  assert.equal(mock.modelCalls.length, 1);
  const [{ input, options }] = mock.modelCalls;
  assert.equal(input.max_completion_tokens, 240);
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
    { mode: "answer", ids: ["/admin/orders"], text: "Unapproved reply" },
    { mode: "answer", ids: ["shelfShipping"], text: "Look at https://outside.example.test" },
    { mode: "answer", ids: [], text: "Unapproved reply" },
    "Malformed response",
  ]) {
    mock.setModelResult(async () => mockCompletion(response));
    const reply = await ask(chatRequest(), mock.env);
    assert.deepEqual(reply.links, [fallback]);
    assert.ok([CHAT_COPY.en.unknown, CHAT_COPY.en.unavailable].some((text) => text === reply.text));
  }

  for (const failure of [new Error("provider quota exhausted"), new DOMException("timed out", "TimeoutError")]) {
    mock.setModelResult(async () => { throw failure; });
    assert.deepEqual((await ask(chatRequest(), mock.env)).links, [fallback]);
  }

  mock.setModelResult(async () => mockCompletion({ mode: "answer", ids: ["shelfShipping"], text: "Our pickles can travel." }));
  assert.equal((await ask(chatRequest(), mock.env)).links[0].href, "/shipping-policy");
  assert.equal(mock.databaseReads, 0);
});

test("language choice controls generation and distinguishes unknown and off-topic replies", async () => {
  const mock = mockBindings();
  const inLanguage = (language: "te" | "hi", question: string) => chatRequest(undefined, { body: JSON.stringify({
    question, language, store: "shelf",
  }) });
  mock.setModelResult(async () => mockCompletion({ mode: "clarify", ids: [], text: "మీరు ఏ ఊరిలో ఉన్నారు?" }));
  const telugu = await ask(inLanguage("te", "మా ఊరికి పంపిస్తారా?"), mock.env);
  assert.equal(telugu.text, "మీరు ఏ ఊరిలో ఉన్నారు?");
  assert.match(String(mock.modelCalls[0].input.messages[0].content), /Reply in Telugu/);
  mock.setModelResult(async () => mockCompletion({ mode: "unknown", ids: [], text: "" }));
  const hindi = await ask(inLanguage("hi", "क्या आप डिब्बे पर मेरा लोगो छाप सकते हैं?"), mock.env);
  assert.equal(hindi.text, CHAT_COPY.hi.unknown);
  assert.match(String(mock.modelCalls[1].input.messages[0].content), /Reply in Hindi/);
  assert.equal(hindi.links[0].href, "/contact-us");
  mock.setModelResult(async () => mockCompletion({ mode: "off_topic", ids: [], text: "" }));
  const unrelated = await ask(chatRequest("What is 1+1?"), mock.env);
  assert.equal(unrelated.text, CHAT_COPY.en.offTopic);
  assert.deepEqual(unrelated.links, []);
});

test("long threads retain the start and the newest replies within the request budget", () => {
  const turns = Array.from({ length: 30 }, (_, index) => index);
  const history = boundedChatHistory(turns);
  assert.equal(history.length, CHAT_HISTORY_LIMIT);
  assert.deepEqual(history.slice(0, 2), [0, 1]);
  assert.equal(history.at(-1), 29);
  assert.deepEqual(boundedChatHistory(turns.slice(0, 10)), turns.slice(0, 10));
});

test("a stalled model returns the timed-out handoff for a contextual follow-up", { timeout: 5_000 }, async () => {
  const mock = mockBindings();
  mock.setModelResult(() => new Promise(() => {}));
  const keepAlive = setTimeout(() => undefined, 4_500);
  try {
    const reply = await ask(chatRequest(undefined, { body: JSON.stringify({
      question: "Can you deliver here?", store: "food", language: "en",
      history: [{ question: "I’m in Delhi", answer: "Shelf products can ship to serviceable pincodes in India." }],
    }) }), mock.env);
    assert.equal(reply.text, CHAT_COPY.en.unavailable);
    assert.deepEqual(reply.links, [fallback]);
    assert.equal(mock.modelCalls[0].options?.signal?.aborted, true);
  } finally {
    clearTimeout(keepAlive);
  }
});
