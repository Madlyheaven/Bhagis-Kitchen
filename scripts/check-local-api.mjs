import assert from "node:assert/strict";

const base = new URL(process.env.BHAGI_WEB_URL ?? "http://localhost:3000");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname), "This check only runs against localhost.");
const date = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
const request = (url, options = {}) => fetch(new URL(url, base), { ...options, signal: AbortSignal.timeout(15_000) });

const response = await request(`/api/food-orders/availability?date=${date}`);
assert.equal(response.status, 200, `Availability returned ${response.status}; start the app with npm run dev.`);
assert.ok(response.headers.get("content-type")?.includes("application/json"));
assert.equal(response.headers.get("cache-control"), "no-store");
const availability = await response.json();
assert.equal(availability.date, date);
for (const meal of ["lunch", "dinner"]) {
  assert.equal(availability.meals[meal].capacity, 7);
  assert.ok(availability.meals[meal].remaining >= 0 && availability.meals[meal].remaining <= 7);
  assert.deepEqual(Object.keys(availability.meals[meal]).sort(), ["capacity", "open", "remaining"], "Internal reservation sources stay out of the public response");
}
assert.equal((await request("/api/food-orders/availability?date=not-a-date")).status, 400);
assert.equal((await request("/api/admin/food-orders")).status, 401);
// Verify that proxying preserves origin checks, without logging in or sending
// credentials. Missing local admin secrets may legitimately return 503.
const sameOrigin = await request("/api/admin/auth", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: base.origin }, body: "{}",
});
assert.ok([400, 503].includes(sameOrigin.status), `Same-origin proxy returned ${sameOrigin.status}`);
assert.equal((await request("/api/admin/auth", {
  method: "POST", headers: { "Content-Type": "application/json", Origin: "https://other.invalid" }, body: "{}",
})).status, 403);
assert.equal((await request("/food/checkout")).status, 200);
console.log("PASS: localhost availability, query forwarding, validation, private admin routes, origin checks and checkout page.");
