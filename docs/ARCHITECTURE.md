# Application architecture

This guide is the review map for Bhagi's Kitchen. It explains why the folders exist, which layer owns each decision, and how a customer action becomes a verified order.

## System at a glance

```text
Browser
  |
  v
Next.js routes (app/)
  |
  +--> feature orchestration (features/)
  |      |
  |      +--> reusable UI (components/)
  |      +--> domain rules and integrations (lib/)
  |      +--> catalogue data (data/)
  |
  v
Cloudflare Worker (worker/index.ts)
  |
  +--> request limits, security headers, admin protection
  +--> API handlers (functions/api/)
           |
           +--> D1 / external delivery APIs / Razorpay / notifications
```

The dependency direction is deliberate:

```text
app -> features -> components -> lib/data
functions/api -> lib/data
```

Lower layers must not import route files. Server API handlers must not import client components.

## Folder responsibilities

| Folder | Responsibility | Examples |
| --- | --- | --- |
| `app/` | Routing, metadata, static-parameter generation, thin route composition | product routes, checkout routes, admin routes |
| `features/` | One business capability with its model, API client, hook, and focused UI pieces | `reviews`, `rewards`, `food-checkout`, `shelf-checkout` |
| `components/ui/` | Store-agnostic primitives and controlled visual effects | buttons, toggles, beam border |
| `components/shared/` | Reusable composed UI with a stable public API | product reviews entry component |
| `components/store/` | Shelf Collection presentation and providers | shelf cart, catalogue cards, offers |
| `components/food/` | Pulavs & Curries presentation | dish cards, slot picker, delivery picker |
| `components/layout/` | Application shell and cross-store navigation | navbar, footer, store switch |
| `lib/store/` | Shelf domain state and pure rules | cart model |
| `lib/food/` | Food domain state, rewards, coupons, slots, payment integration | food cart, reward coupons |
| `lib/services/` | External-service-facing policy | customer shipping fees |
| `functions/api/` | Authoritative server boundaries | create/verify orders, admin APIs |
| `data/` | Typed catalogues and static presentation data | food menu, product content, hero slides |
| `worker/` | Cloudflare request dispatcher and global protection | API routing, rate limits, static assets |

## Runtime shell and store selection

`app/layout.tsx` mounts `SiteShell`. The shell owns the providers and permanent chrome:

```text
AppModeProvider
  FoodCartProvider
    CartProvider
      StoreTransitionProvider
        StoreSwitch + Navbar + active storefront + Footer
```

`lib/app-mode.tsx` is the authority for the active storefront. `StoreReveal` keeps the home experiences coordinated during the animated switch. Admin routes bypass storefront navigation and floating actions.

## Why there are two carts

The carts are intentionally separate because the order models are different.

### Shelf Collection

- Provider: `components/store/CartProvider.tsx`
- Domain model: `lib/store/cart.ts`
- Storage: session storage key `bhagis-kitchen-cart`
- Item identity: packaged-product ID
- Checkout concerns: shipping weight, pincode, coupons, postal address

### Pulavs & Curries

- Provider: `lib/food/cart.tsx`
- Identity rules: `lib/food/cart-identity.ts`
- Item identity: dish plus size, meat preference, and meaningful customization
- Checkout concerns: meal slot, pickup/local delivery, distance, add-ons, food rewards

Combining these providers would make both models less explicit and would risk sending Shelf products through food-delivery rules or vice versa.

## Shelf order flow

```text
Product page
  -> CartProvider
  -> /checkout
  -> client preview of coupon and shipping
  -> POST /api/orders/create
  -> server recalculates catalogue prices, discounts, weight and shipping
  -> Razorpay
  -> POST /api/orders/verify
  -> order confirmation and printable invoice
```

Client totals are previews. `functions/api/orders/create.ts` is authoritative and must reconstruct prices from trusted catalogue data.

## Food order flow

```text
Dish/category page
  -> FoodCartProvider
  -> /food/checkout
  -> select slot and pickup/delivery location
  -> POST /api/food-orders/create
  -> server validates item identity, prices, distance, delivery and rewards
  -> Razorpay
  -> POST /api/food-orders/verify
  -> confirmation, invoice, notification and pending reward
```

Important invariants:

- The server never trusts client-submitted prices.
- Kilogram-only products must carry the kilogram cart identity.
- Free delivery is recalculated from the server-side distance and threshold.
- Combo reference totals and discount caps are enforced server-side.
- Next-order coupons become active only after the source order is delivered.

## Rewards

Reward configuration is store-specific:

- Source thresholds live in `lib/services/shipping-fees.ts` and `lib/food/rewards.ts`.
- UI milestone metadata and progress math live in `features/rewards/progress.ts`.
- Food coupon lifecycle rules live in `lib/food/reward-coupons.ts`.
- Hero and announcement copy imports the same constants instead of duplicating numbers.

This separation lets the UI describe rewards without becoming the authority that grants them.

## Reviews feature example

`components/shared/ProductReviews.tsx` is the stable public component used by product pages. The implementation is feature-local:

```text
features/reviews/
  api.ts                 fetch and submit requests
  types.ts               contracts and validation limits
  useProductReviews.ts   state and orchestration
  components/
    ReviewForm.tsx
    ReviewList.tsx
    ReviewStars.tsx
```

This is the preferred refactoring pattern: a small public entry component, pure contracts, one orchestration hook, and focused UI pieces.

## Worker and API boundary

`worker/index.ts` performs cross-cutting work before route handlers run:

1. Determine request path and request ID.
2. Apply the appropriate rate limiter.
3. Enforce content type and request-size limits.
4. Dispatch to a handler in `functions/api/`.
5. Add security headers.
6. Protect admin pages.
7. Fall through to static assets.

Route handlers own domain validation and persistence. The Worker owns transport-wide policy.

## Admin flow

Admin pages call `adminFetch`, which uses the protected admin session. Admin APIs provide order/story data and accept controlled status changes. Changing a food order to delivered can activate its pending next-order reward; cancellation can revoke it.

## Coding rules

1. Keep route files thin; move business orchestration to `features/`.
2. Keep constants authoritative—do not repeat offer thresholds in JSX.
3. Put pure calculations in `lib/` or a feature model so they can be tested without React.
4. A component should either orchestrate state or render a focused UI section, not both at large scale.
5. Do not merge the Shelf and Food carts simply because both contain a quantity.
6. Validate financial, delivery, identity, and reward rules again on the server.
7. Prefer typed response contracts and explicit normalization at API boundaries.
8. Keep visual primitives independent from business rules.

## Suggested review walkthrough

1. Start at `app/layout.tsx` and `components/layout/SiteShell.tsx`.
2. Explain store authority in `lib/app-mode.tsx` and why there are two carts.
3. Follow one Shelf product from product page to `functions/api/orders/create.ts`.
4. Follow one food dish through cart identity, slot/delivery selection, and `functions/api/food-orders/create.ts`.
5. Show how server verification leads to confirmation and invoice rendering.
6. Show `features/reviews/` as the standard feature structure.
7. Finish at `worker/index.ts` to explain deployment, API dispatch, security, and static assets.
