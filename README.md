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
npm.cmd run test:store-chat
```

Use focused lint while refactoring a feature, then run the full validation set before release.

## Deployment model

Next.js generates the storefront assets. `worker/index.ts` is the Cloudflare Worker entry point: it applies request guards and rate limits, dispatches `/api/*` requests to `functions/api/`, protects admin pages, and serves the generated assets through the `ASSETS` binding.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the detailed request, cart, checkout, payment, reward, and admin flows.

### Chitti in production

Chitti introduces itself and offers English, Telugu and Hindi. The Worker uses
Gemma 4 26B A4B on Workers AI to write short replies from the public catalog and
store policies. The widget sends prior questions, answers and public references
from the same conversation. Once a conversation exceeds 16 completed turns, it
keeps the first two and the latest 14 for each AI request.

The `AI` binding is configured in `wrangler.json` and is applied when deploying
the existing `bhagiskitchen` Worker. It uses the Worker’s Cloudflare account
and requires no model download or separate API key. When ready to publish, run
`npm.cmd run deploy` from an authenticated Wrangler session on that account.

After deployment, verify the `AI` binding in the Worker dashboard and monitor
usage under [Workers AI](https://dash.cloudflare.com/?to=/:account/ai/workers-ai).
Cloudflare currently includes 10,000 Neurons per day. On Workers Free,
AI calls fail after the allowance is used. Workers Paid bills for overage.
Normal chat messages use AI. The welcome screen and fallback replies use no AI. See
[Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).

The chat handler receives only the AI and chat rate-limit bindings. It answers
from published store content and provides a link to My Orders for order
lookups. The browser sends chat requests without session cookies. The model
receives a redacted conversation and public store facts. The Worker resolves
links from approved answer IDs. Cloudflare applies a per-client IP limit of ten
AI calls per minute at each location. The AI deadline is three seconds. If the
model or limiter is unavailable, the Worker can still provide known English
answers or the contact fallback. Questions without verified details get a
separate contact reply in the selected language.
