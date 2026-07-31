"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductAddToCartButton } from "@/components/store/ProductAddToCartButton";
import { getProductHref } from "@/lib/product-content";

const bestsellers = [
  // Archived: Combo Pack — not currently offered
  // {
  //   id: "30-day-slim-transformation-kit",
  //   emoji: "WM",
  //   category: "Combo Packs",
  //   name: "30-Day Slim Transformation Kit",
  //   subtitle: "A structured wellness combo for a month-long routine",
  //   rating: "4.89",
  //   priceNow: 1399,
  //   priceWas: 1475,
  //   badge: "Best Seller",
  // },
  {
    id: "dry-fruit-laddu",
    emoji: "DF",
    category: "Ghee Sweets",
    name: "Dry Fruit Laddu",
    subtitle: "Rich dry fruit goodness in a nourishing festive sweet",
    rating: "4.94",
    priceNow: 299,
    priceWas: 329,
    badge: "Best Seller",
  },
  {
    id: "chicken-boneless-pickle",
    emoji: "🍗",
    category: "Non Veg Pickles",
    name: "Chicken Boneless Pickle",
    subtitle: "Rich spicy boneless chicken pickle with Andhra flavors",
    rating: "4.96",
    priceNow: 339,
    priceWas: 379,
    badge: "Best Seller",
  },
  {
    id: "dubai-kunafa-chocolate",
    emoji: "🍫",
    category: "Chocolates",
    name: "Dubai Kunafa Chocolate",
    subtitle: "Crispy kunafa pastry layered with pistachio and chocolates",
    rating: "4.98",
    priceNow: 299,
    priceWas: 329,
    badge: "Trending",
  },
  {
    id: "sunnundalu",
    emoji: "🍯",
    category: "Ghee Sweets",
    name: "Sunnundalu",
    subtitle: "Traditional homemade sweet made with black gram and Buffalo Ghee",
    rating: "4.95",
    priceNow: 249,
    priceWas: 279,
    badge: "Best Seller",
  },
  {
    id: "mixed-dry-fruit-choclates",
    emoji: "🥜",
    category: "Chocolates",
    name: "Mixed Dry Fruit Choclates",
    subtitle: "Roasted nuts layered with milk and dark chocolate",
    rating: "4.92",
    priceNow: 139,
    priceWas: 159,
    badge: "Loved",
  },
  {
    id: "gongura-chicken-pickle--boneless-",
    emoji: "🌿",
    category: "Non Veg Pickles",
    name: "Gongura Chicken Pickle (Boneless)",
    subtitle: "Tangy, spicy, and richly savory pickle with gongura leaves",
    rating: "4.97",
    priceNow: 379,
    priceWas: 429,
    badge: "Spicy",
  },
];

export function BestsellersSection() {
  return (
    <section className="bg-[#F9F5ED] py-12">
      <div className="site-container">
        <div className="mb-8 flex flex-col justify-between gap-3 rounded-2xl bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] px-5 py-6 text-white sm:px-6 sm:py-8 md:flex-row md:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
              Our Best Sellers are here ❤️‍🔥
            </h2>
            <p className="mt-2 max-w-md text-xs text-white/75 sm:text-sm">
              Our most loved products - tried, tested and trusted by happy Bhagi&apos;s Kitchen customers.
            </p>
          </div>
          <span className="inline-flex self-start rounded-full bg-[#E07B00] px-4 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] md:self-auto">
            Best Sellers
          </span>
        </div>

        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-4 hide-scrollbar">
          {bestsellers.map((product) => (
            <article
              key={product.id}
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
                  <p className="text-[11px] text-[#7A9580]">{product.subtitle}</p>
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-[#F5A623]">*****</span>
                    <span className="font-semibold text-[#7A9580]">{product.rating}</span>
                  </div>
                </div>
              </Link>
              <div className="px-4 pb-3">
                <div className="mt-1 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-[15px] font-extrabold text-[#1A2614]">
                      Rs. {product.priceNow}
                    </span>
                    <span className="text-[11px] text-[#7A9580] line-through">
                      Rs. {product.priceWas}
                    </span>
                  </div>
                  <ProductAddToCartButton
                    id={product.id}
                    name={product.name}
                    price={product.priceNow}
                    category={product.category}
                    className="rounded-lg bg-[#1B4332] px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-white hover:bg-[#2D6A4F]"
                  />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Button asChild variant="outline" className="rounded-full border-[#2D6A4F] px-6 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#2D6A4F] hover:bg-[#2D6A4F] hover:text-white">
            <Link href="/products">View All Products -&gt;</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
