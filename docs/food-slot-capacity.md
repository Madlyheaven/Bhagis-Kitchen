# Meal capacity

## Local setup

Run `npm.cmd run dev`, which starts both Next.js and the local Cloudflare Worker
and applies pending local D1 migrations first. The Next.js dev server proxies
`/api/*` to the Worker; Next.js alone cannot serve `functions/api/` handlers.
Startup checks slot availability before making the storefront available.
Run `npm.cmd run check:local-api` to verify the complete local request path.
This setup does not run remote migrations or use production data.

## Capacity and kitchen holds

Each India calendar day has seven lunch and seven dinner order slots. One checkout
uses one slot, regardless of dish quantity. The server checks the ordering
window and atomically claims capacity before creating a payment order.

Apply migrations `0013_food_slot_capacity.sql` and
`0014_food_meal_kitchen_holds.sql` to D1 before deploying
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
orders or admin order notifications. Real orders and checkout reservations add
to them. Customers see one combined “1 slot reserved” / “N slots reserved” count
and one colour for all reserved slots. Customer copy does not describe internal
kitchen holds, and public availability responses omit the `kitchenHeld` field.

At 7:40 AM, a day with three scheduled holds and one actual lunch order shows
“4 slots reserved” and “3 of 7 order slots left.” Internally this is three
kitchen-held slots plus one order/payment reservation.
The customer limit after all holds arrive is four to six orders per meal,
depending on the day's plan. Earlier bookings are honoured up to the hard seven.

At 4:50 PM, if all three dinner holds have arrived and one real dinner order
exists, dinner similarly shows “4 slots reserved” and “3 of 7 order slots left.”
Dinner availability is not reduced by the morning lunch holds.

## Payment reservations

An order whose Razorpay modal has opened keeps its slot, including after a
failed payment attempt or modal dismissal. The same gateway order remains
payable; automatically expiring it could oversell the kitchen if payment arrives
late. The server reuses the same checkout for unchanged details through a stored
request hash and idempotency key. The picker still needs a reliable resume path
when that customer's reservation has taken the last available slot; polling can
currently disable their selected meal once general availability reaches zero.

Preparation holds expire in five minutes if a request dies before it is pinned
for gateway creation. Normal gateway-creation failures release uncreated holds.
Once a payable checkout exists, its capacity is intentionally retained. Abandoned
payable checkouts can therefore reduce available order slots for that meal. They
must only be released after payment operations establishes that the gateway
order cannot receive a later payment; no automatic timeout is safe here.

Those abandoned-payment and last-slot retry issues remain launch blockers.
Splitting lunch and dinner kitchen schedules does not resolve them.

The ledger survives pending-order housekeeping. Existing orders made before this
feature also consume capacity. Already-overbooked dates close to new orders;
existing bookings are preserved.

The checkout picker refreshes every 20 seconds and on window focus. The Pay
button stays usable with missing details, lists what remains, and focuses the
first missing input. The gateway opens only after validation and server capacity
checks. WhatsApp remains available for help, while slot booking uses checkout.

Run the regression script with Node 24 and the project's installed `tsx`:
`node --import tsx scripts/test-food-slot-capacity.mjs`.
