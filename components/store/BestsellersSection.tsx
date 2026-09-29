"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  getAllProductContent,
  getProductHref,
  slugifyProductName,
} from "@/lib/product-content";

// ── Bestseller product names — must match names in data/products/*.ts exactly ──
const BESTSELLER_NAMES = [
  "Dry Fruit Laddu",
  "Chicken Boneless Pickle",
  "Dubai Kunafa Chocolate",
  "Sunnundalu",
  "Mixed Dry Fruit Choclates",
  "Gongura Chicken Pickle (Boneless)",
];

const BESTSELLER_META: Record<
  string,
  { emoji: string; subtitle: string; rating: string; badge: string }
> = {
  "Dry Fruit Laddu": {
    emoji: "DF",
    subtitle: "Rich dry fruit goodness in a nourishing festive sweet",
    rating: "4.94",
    badge: "Best Seller",
  },
  "Chicken Boneless Pickle": {
    emoji: "🍗",
    subtitle: "Rich spicy boneless chicken pickle with Andhra flavors",
    rating: "4.96",
    badge: "Best Seller",
  },
  "Dubai Kunafa Chocolate": {
    emoji: "🍫",
    subtitle: "Crispy kunafa pastry layered with pistachio and chocolates",
    rating: "4.98",
    badge: "Trending",
  },
  Sunnundalu: {
    emoji: "🍯",
    subtitle:
      "Traditional homemade sweet made with black gram and Buffalo Ghee",
    rating: "4.95",
    badge: "Best Seller",
  },
  "Mixed Dry Fruit Choclates": {
    emoji: "🥜",
    subtitle: "Roasted nuts layered with milk and dark chocolate",
    rating: "4.92",
    badge: "Loved",
  },
  "Gongura Chicken Pickle (Boneless)": {
    emoji: "🌿",
    subtitle: "Tangy, spicy, and richly savory pickle with gongura leaves",
    rating: "4.97",
    badge: "Spicy",
  },
};

// Build bestseller list from real product data at module load time (static import, no fetch)
const allProducts = getAllProductContent();
const bestsellers = BESTSELLER_NAMES.flatMap((name) => {
  const product = allProducts.find((p) => p.name === name);
  if (!product) return [];
  const meta = BESTSELLER_META[name];
  const firstOption = product.priceOptions[0];
  return [
    {
      slug: slugifyProductName(name),
      name: product.name,
      category: product.category,
      emoji: meta.emoji,
      subtitle: meta.subtitle,
      rating: meta.rating,
      badge: meta.badge,
      startingPrice: firstOption.price,
    },
  ];
});

export function BestsellersSection() {
  return (
    <section className="bg-[#F9F5ED] py-12">
      <div className="site-container">
        <div className="mb-8 flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] px-5 py-6 text-white sm:px-6 sm:py-8 md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
              Our Best Sellers ❤️‍🔥
            </h2>
            <p className="mt-2 max-w-md text-xs text-white/75 sm:text-sm">
              Our most loved products — tried, tested and trusted by happy
              Bhagi&apos;s Kitchen customers.
            </p>
          </div>
          <span className="inline-flex self-start rounded-full bg-[#E07B00] px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] md:self-auto">
            Best Sellers
          </span>
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 hide-scrollbar">
          {bestsellers.map((product) => (
            <article
              key={product.slug}
              className="group relative flex-shrink-0 snap-start overflow-hidden rounded-2xl border border-[#D4E8DA] bg-white text-xs shadow-[0_8px_30px_rgba(27,67,50,0.10)] transition-all duration-300 hover:-translate-y-2 hover:border-[#74C69D] hover:shadow-[0_20px_50px_rgba(27,67,50,0.18)] w-[calc(100%-2rem)] sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)]"
            >
              <div className="absolute left-3 top-3 space-y-1 text-[9px] font-extrabold uppercase">
                <span className="inline-flex rounded-full bg-[#E07B00] px-2 py-0.5 text-white">
                  {product.badge}
                </span>
              </div>
              <Link href={getProductHref(product.name)} className="block">
                <div className="flex aspect-square items-center justify-center bg-gradient-to-b from-[#F0FAF3] to-[#D8F3DC] text-5xl font-black text-[#1B4332]">
                  {product.emoji}
                </div>
                <div className="space-y-2 px-4 py-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#40916C]">
                    {product.category}
                  </p>
                  <h3 className="text-[13px] font-bold text-[#1A2614] transition group-hover:text-[#1B4332]">
                    {product.name}
                  </h3>
                  <p className="text-[11px] text-[#7A9580]">
                    {product.subtitle}
                  </p>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-[#F5A623]">★★★★★</span>
                    <span className="font-semibold text-[#7A9580]">
                      {product.rating}
                    </span>
                  </div>
                </div>
              </Link>
              <div className="px-4 pb-4">
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-[10px] text-[#7A9580]">from</span>
                    <span className="text-[15px] font-extrabold text-[#1A2614]">
                      Rs. {product.startingPrice}
                    </span>
                  </div>
                  <Link
                    href={getProductHref(product.name)}
                    className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white transition hover:bg-[#2D6A4F]"
                  >
                    Shop Now
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/products"
            className="inline-flex items-center rounded-full border border-[#2D6A4F] px-6 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#2D6A4F] transition hover:bg-[#2D6A4F] hover:text-white"
          >
            View All Products <ChevronRight className="ml-1 h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
