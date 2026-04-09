"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ProductAddToCartButton } from "@/components/store/ProductAddToCartButton";
import { getProductHref } from "@/lib/product-content";

const items = [
  {
    id: "30-day-slim-transformation-kit",
    emoji: "30",
    name: "30-Day Slim Transformation Kit",
    subtitle: "Structured combo for a complete slim routine",
    priceNow: 1399,
    priceWas: 1475,
    rating: "4.89",
  },
  {
    id: "slim-fit-nutrition-malt",
    emoji: "SM",
    name: "Slim - Fit Nutrition Malt",
    subtitle: "Seed-and-grain malt for a filling routine",
    priceNow: 149,
    priceWas: 179,
    rating: "4.89",
  },
  {
    id: "15-day-slim-transformation-kit",
    emoji: "15",
    name: "15-Day Slim Transformation Kit",
    subtitle: "Short-format combo for a lighter trial routine",
    priceNow: 799,
    priceWas: 817,
    rating: "4.83",
  },
  {
    id: "slim-n-d-tox-herbal-mix",
    emoji: "TEA",
    name: "Slim N D-Tox Herbal Mix",
    subtitle: "Warm herbal infusion for a light tea routine",
    priceNow: 199,
    priceWas: 229,
    rating: "4.58",
  },
];

export function WeightManagementSection() {
  return (
    <section className="bg-[#FFFDF7] py-12">
      <div className="site-container">
        <header className="mb-6 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
            Weight Management
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#1A2614] sm:text-4xl">
            Stay Light &amp; Stay <span className="italic">Confident</span>
          </h2>
        </header>

        <div className="flex flex-col gap-6 md:grid md:grid-cols-[280px,1fr] md:gap-8 lg:grid-cols-[320px,1fr]">
          <div className="rounded-2xl bg-gradient-to-br from-[#1B4332] via-[#3A7D3A] to-[#52B788] px-6 py-8 text-center text-white md:sticky md:top-24 md:self-start">
            <div className="mb-3 text-5xl">WM</div>
            <h3 className="font-serif text-2xl font-semibold">
              Natural <span className="italic text-[#D8F3DC]">Slimming</span> Solutions
            </h3>
            <p className="mt-2 text-xs text-white/75">
              Lose weight the right way - with nourishing blends crafted for sustainable, everyday results.
            </p>
            <Button asChild size="sm" className="mt-4 rounded-full bg-[#E07B00] px-5 text-xs font-bold text-white hover:bg-[#c96f00]">
              <Link href="/products?q=slim">Explore Range</Link>
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {items.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-2xl border border-[#D4E8DA] bg-white text-xs shadow-sm"
              >
                <Link href={getProductHref(item.name)} className="block">
                  <div className="flex h-32 items-center justify-center bg-gradient-to-b from-[#F0FAF3] to-[#D8F3DC] text-3xl font-black text-[#1B4332] sm:h-36 sm:text-4xl">
                    {item.emoji}
                  </div>
                  <div className="space-y-2 px-3 py-3 sm:px-4">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#40916C]">
                      Weight Management
                    </p>
                    <h3 className="text-[12px] font-bold leading-snug text-[#1A2614] sm:text-[13px]">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-[#7A9580]">{item.subtitle}</p>
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-[#F5A623]">*****</span>
                      <span className="font-semibold text-[#7A9580]">{item.rating}</span>
                    </div>
                  </div>
                </Link>
                <div className="px-3 pb-3 sm:px-4">
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[14px] font-extrabold text-[#1A2614] sm:text-[15px]">
                        Rs. {item.priceNow}
                      </span>
                      <span className="text-[10px] text-[#7A9580] line-through sm:text-[11px]">
                        Rs. {item.priceWas}
                      </span>
                    </div>
                    <ProductAddToCartButton
                      id={item.id}
                      name={item.name}
                      price={item.priceNow}
                      category="Weight Management"
                      className="rounded-lg bg-[#1B4332] px-2 py-1 text-[9px] font-extrabold uppercase tracking-[0.1em] text-white hover:bg-[#2D6A4F] sm:px-3 sm:text-[10px]"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
