# Meal capacity

## Local setup

Run `npm.cmd run dev`, which starts both Next.js and the local Cloudflare Worker
and applies pending local D1 migrations first. The Next.js dev server proxies
`/api/*` to the Worker; Next.js alone cannot serve `functions/api/` handlers.
Startup checks slot availability before making the storefront available.
Run `npm.cmd run check:local-api` to verify the complete local request path.
This setup does not run remote migrations or use production data.

## Capacity and kitchen holds

Each India calendar day normally has seven lunch and seven dinner order slots.
One successfully paid order uses one slot, regardless of dish quantity. Opening
Razorpay, abandoning checkout, or failing payment does not use an order slot.
The server checks the ordering window and current availability before creating
a payment order, and stops new checkouts when that meal is full.

Apply migrations `0013_food_slot_capacity.sql` and
`0014_food_meal_kitchen_holds.sql` and `0015_food_paid_capacity_alert.sql` to D1 before deploying
the accompanying Worker and frontend. There are no changes to shelf checkout.

The first availability request creates independent random kitchen-hold plans
for lunch and dinner on that date. Each meal gets its own random one to three
holds, persisted across visitors and refreshes:

- Lunch: the first hold lands between 6–6:30 AM IST, the second (if present)
  between 6:30–7 AM, and the third (if present) between 7–7:30 AM.
- Dinner: holds land between 3–5 PM IST. One hold can land anywhere in those
  two hours; two holds use one random time in each hour; three holds use one
  random time in each 40-minute window. All times fall before 5 PM, when the
  existing dinner ordering window closes.

Morning holds only reduce lunch availability; evening holds only reduce dinner
availability. A day can have one lunch hold and three dinner holds, or any other
independent combination. Migration 0014 preserves existing morning plans as
lunch plans and keeps the legacy table for rollback.

Future dates only acquire their holds as that date's scheduled times arrive.
Holds only use free capacity and cannot displace
existing orders. They remain internal capacity records and never become customer
orders or admin order notifications. Only confirmed paid customer orders add
to them. Customers see one combined “1 slot reserved” / “N slots reserved” count
and one colour for all reserved slots. Customer copy does not describe internal
kitchen holds, and public availability responses omit the `kitchenHeld` field.

At 7:40 AM, a day with three scheduled holds and one actual lunch order shows
“4 slots reserved” and “3 of 7 order slots left.” Internally this is three
kitchen-held slots plus one confirmed paid order.
The customer limit after all holds arrive is four to six orders per meal,
depending on the day's plan. Earlier paid orders are honoured. The exception
for payments completing simultaneously is described below.

At 4:50 PM, if all three dinner holds have arrived and one real dinner order
exists, dinner similarly shows “4 slots reserved” and “3 of 7 order slots left.”
Dinner availability is not reduced by the morning lunch holds.

## Payment confirmation and simultaneous payments

Availability counts only `food_orders.payment_status = 'paid'` alongside the
scheduled kitchen holds. Old `food_slot_reservations` rows are ignored, including
permanent rows from abandoned or failed checkouts; no ledger cleanup is required
to restore their availability. New checkouts do not write that legacy ledger.

The checkout callback verifies the signature and fetches Razorpay's payment to
check its order, currency, amount and captured status. An authorized payment
does not fill a slot; the browser briefly retries while capture is pending.
The signed `payment.captured` webhook also confirms payment if the customer
closes the page. Callback and webhook use the same conditional database update,
so only the first successful transition schedules an owner order notification.
A delayed `payment.failed` event cannot undo a confirmed payment.

Without checkout holds, multiple customers can open payment while one slot is
available. The owner explicitly chose to **accept extra captured payments and
notify her**, rather than refund them. A payment that arrives after paid orders
plus the scheduled holds fill the planned capacity is saved as paid with
`over_capacity = 1`. It appears as a real paid order in the admin dashboard with
an extra-order warning, and its normal Telegram order message includes a
prominent extra-paid-order alert. The customer receives their normal confirmation.
The flag is recorded atomically with payment confirmation and survives retries.

Seven orders per meal is therefore the normal checkout limit, not a hard limit
on already-open payments completing. Availability never goes below zero and no
new checkout is opened once the meal is full. No payment is automatically refunded.
Only real paid orders enter admin lists, totals and notifications.

The checkout picker refreshes every 20 seconds and on window focus. The Pay
button stays usable with missing details, lists what remains, and focuses the
first missing input. The gateway opens only after validation and server capacity
checks. WhatsApp remains available for help, while slot booking uses checkout.

Run the regression script with Node 24 and the project's installed `tsx`:
`node --import tsx scripts/test-food-slot-capacity.mjs`.
