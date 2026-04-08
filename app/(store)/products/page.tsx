
"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ProductAddToCartButton } from "@/components/store/ProductAddToCartButton";
import { getAllProductContent, getProductHref } from "@/lib/product-content";

const allProducts = getAllProductContent();

const matchesQuery = (value: string, query: string) =>
  value.toLowerCase().includes(query);

export default function ProductsPage() {
  const searchParams = useSearchParams();
  const rawQuery = searchParams.get("q")?.trim() ?? "";
  const query = rawQuery.toLowerCase();

  const products = useMemo(() => {
    if (!query) {
      return allProducts;
    }

    return allProducts.filter((product) => {
      const searchableText = [
        product.name,
        product.category,
        product.description,
        ...product.ingredients,
        ...product.healthBenefits,
      ].join(" ");

      return matchesQuery(searchableText, query);
    });
  }, [query]);

  return (
    <main className="bg-[#FFFDF7] py-10 sm:py-12">
      <div className="site-container">
        <div className="rounded-[28px] bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#52B788] px-6 py-8 text-white sm:px-8 sm:py-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#D8F3DC]">
            Product Catalog
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
            Explore Bhagi&apos;s Kitchen
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-white/80">
            Browse all the products currently added to your catalog. Use the home page shortcuts or search terms like malt, pickle, hair, sweet, or slim to narrow things down.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="rounded-full bg-white/15 px-4 py-2">
              {products.length} product{products.length === 1 ? "" : "s"}
            </span>
            {rawQuery ? (
              <>
                <span className="rounded-full bg-white/15 px-4 py-2">
                  Filter: {rawQuery}
                </span>
                <Link
                  href="/products"
                  className="rounded-full border border-white/30 px-4 py-2 text-white transition hover:bg-white/10"
                >
                  Clear filter
                </Link>
              </>
            ) : null}
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const startingPrice = Math.min(
              ...product.priceOptions.map((option) => option.price),
            );

            return (
              <article
                key={product.name}
                className="flex h-full flex-col rounded-[26px] border border-[#D4E8DA] bg-white p-5 shadow-[0_12px_30px_rgba(27,67,50,0.06)]"
              >
                <Link href={getProductHref(product.name)} className="block">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#40916C]">
                    {product.category}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1A2614] transition hover:text-[#1B4332]">
                    {product.name}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-[#5A7059]">
                    {product.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {product.priceOptions.map((option) => (
                      <span
                        key={option.quantity}
                        className="rounded-full bg-[#F0FAF3] px-3 py-1.5 text-xs font-semibold text-[#1B4332]"
                      >
                        {option.quantity}: Rs. {option.price}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {product.ingredients.slice(0, 4).map((ingredient) => (
                      <span
                        key={ingredient}
                        className="rounded-full border border-[#D4E8DA] px-3 py-1.5 text-xs text-[#51674F]"
                      >
                        {ingredient}
                      </span>
                    ))}
                  </div>
                </Link>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A9580]">
                      Starting at
                    </p>
                    <p className="text-2xl font-extrabold text-[#1A2614]">
                      Rs. {startingPrice}
                    </p>
                  </div>
                  <ProductAddToCartButton
                    id={product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}
                    name={product.name}
                    price={startingPrice}
                    category={product.category}
                    className="rounded-full bg-[#1B4332] px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F]"
                  />
                </div>
              </article>
            );
          })}
        </div>

        {products.length === 0 ? (
          <div className="mt-8 rounded-[24px] border border-dashed border-[#D4E8DA] bg-white px-6 py-10 text-center">
            <p className="text-lg font-semibold text-[#1A2614]">No products matched that search.</p>
            <p className="mt-2 text-sm text-[#7A9580]">
              Try a broader keyword or head back to the full catalog.
            </p>
            <Button asChild className="mt-4 rounded-full bg-[#1B4332] px-5 text-white hover:bg-[#2D6A4F]">
              <Link href="/products">View all products</Link>
            </Button>
          </div>
        ) : null}
      </div>
    </main>
  );
}
