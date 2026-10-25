# Bhagi's Kitchen

Bhagi's Kitchen is a two-store commerce application:

- **Shelf Collection** sells packaged products with shipping, coupons, and a standard cart.
- **Pulavs & Curries** sells freshly prepared food with meal slots, local-delivery rules, rewards, and a separate food cart.

The stores share the application shell and design system, but intentionally keep their cart models, checkout rules, order APIs, and rewards separate.

## Start here

- [Architecture and application flows](docs/ARCHITECTURE.md)
- `app/` — route entry points only
- `features/` — complete business features and their UI orchestration
- `components/` — reusable visual components
- `lib/` — framework-independent domain rules and integrations
- `functions/api/` — Cloudflare Worker API handlers
- `data/` — catalogue and presentation data

## Local development

```bash
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:3000`.

`npm run dev` applies pending migrations to **local D1**, starts the Cloudflare
API on `127.0.0.1:8787`, checks that slot availability is ready, and then starts
Next.js. Next proxies `/api/*` to that local Worker. Both services stop together
with Ctrl+C. Production bindings and data are not used.

If either port is occupied, stop its existing dev command first. Set
`BHAGI_API_PORT` to choose another API port, or pass `-- --port 3001` to choose
another storefront port. `npm run dev:web` starts only Next.js and requires an
already-running API; use `npm run dev` for the complete application.

After startup, run `npm run check:local-api` to verify availability and API
routing through the storefront. For another storefront port, set
`BHAGI_WEB_URL` to its localhost URL before running that check.

## Validation

```bash
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd run test:coupons
```

Use focused lint while refactoring a feature, then run the full validation set before release.

## Deployment model

Next.js generates the storefront assets. `worker/index.ts` is the Cloudflare Worker entry point: it applies request guards and rate limits, dispatches `/api/*` requests to `functions/api/`, protects admin pages, and serves the generated assets through the `ASSETS` binding.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the detailed request, cart, checkout, payment, reward, and admin flows.
