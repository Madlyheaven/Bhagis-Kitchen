import { Suspense } from "react";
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
        {/* Header banner skeleton */}
        <div className="rounded-[28px] bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#52B788] px-6 py-8 sm:px-8 sm:py-10 animate-pulse">
          <div className="h-3 w-28 rounded-full bg-white/20" />
          <div className="mt-3 h-8 w-64 rounded-full bg-white/20" />
          <div className="mt-4 h-4 w-full max-w-lg rounded-full bg-white/15" />
          <div className="mt-2 h-4 w-3/4 max-w-md rounded-full bg-white/10" />
          <div className="mt-5 flex gap-3">
            <div className="h-8 w-24 rounded-full bg-white/15" />
            <div className="h-8 w-28 rounded-full bg-white/15" />
          </div>
        </div>

        {/* Card grid skeleton — 9 cards matching the 3-column layout */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="flex h-full flex-col rounded-[26px] border border-[#D4E8DA] bg-white p-5 shadow-[0_10px_40px_rgba(27,67,50,0.06)] animate-pulse"
            >
              {/* Image placeholder */}
              <div className="mb-4 aspect-square w-full rounded-[22px] bg-[#E8F5EE]" />
              {/* Category */}
              <div className="h-2.5 w-20 rounded-full bg-[#D4E8DA]" />
              {/* Name */}
              <div className="mt-3 h-6 w-3/4 rounded-full bg-[#E8F5EE]" />
              {/* Description lines */}
              <div className="mt-3 space-y-2">
                <div className="h-3 w-full rounded-full bg-[#F0FAF3]" />
                <div className="h-3 w-5/6 rounded-full bg-[#F0FAF3]" />
              </div>
              {/* Price tag */}
              <div className="mt-4 h-6 w-24 rounded-full bg-[#D4E8DA]" />
              {/* Ingredient tags */}
              <div className="mt-4 flex gap-2">
                <div className="h-6 w-16 rounded-full bg-[#F0FAF3]" />
                <div className="h-6 w-20 rounded-full bg-[#F0FAF3]" />
                <div className="h-6 w-14 rounded-full bg-[#F0FAF3]" />
              </div>
              {/* CTA row */}
              <div className="mt-5 flex items-center justify-between">
                <div className="space-y-1.5">
                  <div className="h-2.5 w-16 rounded-full bg-[#D4E8DA]" />
                  <div className="h-7 w-20 rounded-full bg-[#E8F5EE]" />
                </div>
                <div className="h-9 w-28 rounded-full bg-[#1B4332]/20" />
              </div>
            </div>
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
