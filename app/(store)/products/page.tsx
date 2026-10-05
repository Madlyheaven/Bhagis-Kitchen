import { Fragment, Suspense } from "react";
import type { Metadata } from "next";
import { ProductsClient } from "./ProductsClient";

// ── Revalidate once per hour so the server-rendered shell is cached by
// the OpenNext KV cache rather than re-rendered on every request.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Products | Bhagi's Kitchen",
  description:
    "Browse Bhagi's Kitchen's full product catalog — handcrafted sweets, chocolates, dry fruit snacks, pickles and more. Filter by category or search for your favourite.",
};

// ── Skeleton shown while the client component hydrates ──────────────────────
function ProductsLoadingSkeleton() {
  return (
    <main className="bg-[#FFFDF7] py-10 sm:py-12">
      <div className="site-container">
        <div className="h-4 w-14 animate-pulse rounded-full bg-[#D4E8DA]" />

        <div className="mt-4 animate-pulse border-b border-[#DDE9E0] pb-5">
          <div className="h-9 w-40 rounded-full bg-[#D4E8DA]" />
          <div className="mt-3 h-4 w-full max-w-md rounded-full bg-[#E8F5EE]" />
        </div>

        <div className="mt-5 flex justify-end">
          <div className="h-4 w-24 animate-pulse rounded-full bg-[#E8F5EE]" />
        </div>

        {/* Card grid skeleton — 9 cards matching the 3-column layout */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 12 }).map((_, i) => (
            <Fragment key={i}>
              {i === 4 ? (
                <div className="col-span-full h-24 animate-pulse rounded-2xl border border-[#D4E8DA] bg-white" />
              ) : null}
              <div className="flex h-full animate-pulse flex-col rounded-lg border border-[#D4E8DA] bg-white p-3 shadow-sm">
                <div className="aspect-square w-full rounded-xl bg-[#E8F5EE]" />
                <div className="mt-3 h-2.5 w-16 rounded-full bg-[#D4E8DA]" />
                <div className="mt-2 h-4 w-3/4 rounded-full bg-[#E8F5EE]" />
                <div className="mt-2 space-y-1.5">
                  <div className="h-2.5 w-full rounded-full bg-[#F0FAF3]" />
                  <div className="h-2.5 w-5/6 rounded-full bg-[#F0FAF3]" />
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div className="h-4 w-12 rounded-full bg-[#D4E8DA]" />
                  <div className="h-8 w-[72px] rounded-full bg-[#D4E8DA]" />
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </main>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
// Server component: renders a static shell and a Suspense boundary.
// The Suspense boundary allows Next.js to cache this shell via the KV cache
// instead of re-rendering the full React tree on every request.
export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsLoadingSkeleton />}>
      <ProductsClient />
    </Suspense>
  );
}
