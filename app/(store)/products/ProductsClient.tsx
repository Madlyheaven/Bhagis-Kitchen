"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ProductAddToCartButton } from "@/components/store/ProductAddToCartButton";
import {
  getChocolateSalePrice,
  CHOCOLATE_SALE_BADGE,
} from "@/lib/chocolate-sale";
import { NotFoundIllustration } from "@/components/layout/NotFoundIllustration";
import { getAllProductContent, getProductHref } from "@/lib/product-content";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";

const allProducts = getAllProductContent();
const CATEGORY_OPTIONS = Array.from(
  new Set(allProducts.map((product) => product.category)),
).sort((a, b) => a.localeCompare(b));

const PRODUCTS_PER_PAGE = 12;

const validQueryPattern = /^[A-Za-z0-9\s]+$/;

const normalizeSearchValue = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const matchesQuery = (searchableText: string, query: string) => {
  const normalizedText = normalizeSearchValue(searchableText);
  const normalizedQuery = normalizeSearchValue(query);

  if (
    (normalizedQuery === "hair care" ||
      normalizedQuery === "hair oils" ||
      normalizedQuery === "hair") &&
    normalizedText.includes("radiance skin glow oil")
  ) {
    return false;
  }

  return normalizedText.includes(normalizedQuery);
};

const getProductPreview = (description: string) => {
  const trimmed = description.trim();
  if (trimmed.length <= 110) return trimmed;
  return `${trimmed.slice(0, 107).trimEnd()}...`;
};

const getProductMonogram = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

function buildHref(query: string, page: number) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/products${qs ? `?${qs}` : ""}`;
}

function CategoryDropdown({
  selected,
  onToggle,
}: {
  selected: Set<string>;
  onToggle: (category: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((current) => !current)}
        className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
          selected.size > 0
            ? "border-[#2D6A4F] bg-[#F0FAF3] text-[#1B4332]"
            : "border-[#D4E8DA] bg-white text-[#1A2614] hover:border-[#40916C] hover:text-[#1B4332]"
        }`}
      >
        Category
        {selected.size > 0 ? (
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1B4332] text-[9px] font-bold text-white">
            {selected.size}
          </span>
        ) : null}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-50 mt-2 min-w-[210px] overflow-hidden rounded-2xl border border-[#D4E8DA] bg-white py-2 shadow-[0_18px_45px_rgba(27,67,50,0.16)]"
        >
          {CATEGORY_OPTIONS.map((category) => {
            const checked = selected.has(category);

            return (
              <button
                key={category}
                type="button"
                role="menuitemcheckbox"
                aria-checked={checked}
                onClick={() => onToggle(category)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-medium text-[#1A2614] transition hover:bg-[#F0FAF3]"
              >
                <span
                  className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border transition ${
                    checked
                      ? "border-[#1B4332] bg-[#1B4332]"
                      : "border-[#BFD8C7] bg-white"
                  }`}
                >
                  {checked ? (
                    <Check className="h-2.5 w-2.5 text-white" />
                  ) : null}
                </span>
                {category}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

export function ProductsClient() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    new Set(),
  );
  const rawQuery = searchParams.get("q")?.trim() ?? "";
  const query = rawQuery.toLowerCase();
  const hasInvalidCharacters =
    rawQuery.length > 0 && !validQueryPattern.test(rawQuery);
  const isAllProductsPage = pathname === "/products";

  // When query changes, always reset to page 1
  const currentPage = hasInvalidCharacters
    ? 1
    : Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));

  const filteredProducts = useMemo(() => {
    if (hasInvalidCharacters) return [];

    let filtered = [...allProducts];

    if (query) {
      filtered = filtered.filter((product) => {
        const searchableText = [
          product.name,
          product.category,
          product.description,
          ...product.ingredients,
          ...product.healthBenefits,
          ...(product.tags ?? []),
        ].join(" ");
        return matchesQuery(searchableText, query);
      });
    }

    if (selectedCategories.size > 0) {
      filtered = filtered.filter((product) =>
        selectedCategories.has(product.category),
      );
    }

    filtered = filtered.sort((a, b) => {
      // 1. Special case for 'kids' query first
      if (query === "kids") {
        const priority = (name: string) => {
          if (name === "Dubai Kunafa Chocolate") return 2;
          if (name === "Kunafa Bites") return 1;
          return 0;
        };
        const pReturn = priority(b.name) - priority(a.name);
        if (pReturn !== 0) return pReturn;
      }

      // 2. Global sorting for Trending
      if (a.isTrending !== b.isTrending) {
        return a.isTrending ? -1 : 1;
      }

      return 0;
    });

    return filtered;
  }, [hasInvalidCharacters, query, selectedCategories]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PRODUCTS_PER_PAGE;
  const pageProducts = filteredProducts.slice(
    pageStart,
    pageStart + PRODUCTS_PER_PAGE,
  );

  // Build a smart page number array with ellipsis: [1, ..., 4, 5, 6, ..., 12]
  function getPageNumbers(
    current: number,
    total: number,
  ): (number | "ellipsis")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages: (number | "ellipsis")[] = [1];
    if (current > 3) pages.push("ellipsis");
    for (
      let i = Math.max(2, current - 1);
      i <= Math.min(total - 1, current + 1);
      i++
    ) {
      pages.push(i);
    }
    if (current < total - 2) pages.push("ellipsis");
    pages.push(total);
    return pages;
  }

  const pageNumbers = getPageNumbers(safePage, totalPages);

  function toggleCategory(category: string) {
    setSelectedCategories((current) => {
      const next = new Set(current);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });

    if (currentPage !== 1) {
      router.replace(buildHref(rawQuery, 1), { scroll: false });
    }
  }

  return (
    <main className="bg-[#FFFDF7] py-10 sm:py-12">
      <div className="site-container">
        {/* Header banner */}
        <div className="rounded-[28px] bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#52B788] px-6 py-8 text-white sm:px-8 sm:py-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#D8F3DC]">
            Product Catalog
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">
            Explore Bhagi&apos;s Kitchen
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-white/80">
            Browse all the products currently added to your catalog. Use the
            home page shortcuts or search terms like pickle, hair, sweet,
            chocolate, or slim to narrow things down.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="rounded-full bg-white/15 px-4 py-2">
              {filteredProducts.length} product
              {filteredProducts.length === 1 ? "" : "s"}
            </span>
            {isAllProductsPage ? (
              <CategoryDropdown
                selected={selectedCategories}
                onToggle={toggleCategory}
              />
            ) : null}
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
            {selectedCategories.size > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategories(new Set());
                  if (currentPage !== 1) {
                    router.replace(buildHref(rawQuery, 1), { scroll: false });
                  }
                }}
                className="rounded-full border border-white/30 px-4 py-2 text-white transition hover:bg-white/10"
              >
                Clear categories
              </button>
            ) : null}
          </div>
        </div>

        {/* Offer progress bar */}
        <OfferProgressBar className="mt-5" />

        {/* Catalog status */}
        <div className="mt-5 flex justify-end">
          <p className="text-xs text-[#7A9580]">
            {filteredProducts.length === 0
              ? "No products match your filters"
              : `${filteredProducts.length} product${filteredProducts.length === 1 ? "" : "s"} found`}
          </p>
        </div>

        {/* Product grid */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5 xl:grid-cols-5">
          {pageProducts.map((product) => {
            const startingPrice = Math.min(
              ...product.priceOptions.map((option) => option.price),
            );
            const preview = getProductPreview(product.description);
            const monogram = getProductMonogram(product.name);

            return (
              <article
                key={product.name}
                className="group relative flex h-full flex-col rounded-[26px] border border-[#D4E8DA] bg-white p-5 shadow-[0_10px_40px_rgba(27,67,50,0.10)] transition-all duration-300 hover:-translate-y-2 hover:border-[#74C69D] hover:shadow-[0_20px_60px_rgba(27,67,50,0.20)]"
              >
                {product.isTrending && (
                  <div className="absolute right-3 top-3 z-10 flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-md animate-pulse">
                    <span>🔥 Trending</span>
                  </div>
                )}
                <Link
                  href={getProductHref(product.name)}
                  className="flex flex-1 flex-col"
                >
                  <div className="mb-4 flex aspect-square items-center justify-center rounded-[22px] border border-[#D4E8DA] bg-gradient-to-br from-[#F0FAF3] via-[#FFFDF7] to-[#D8F3DC] text-4xl font-black tracking-[0.12em] text-[#1B4332]">
                    {monogram || "BK"}
                  </div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#40916C]">
                    {product.category}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl font-semibold text-[#1A2614] transition hover:text-[#1B4332]">
                    {product.name}
                  </h2>
                  <p
                    className="mt-3 min-h-[3.5rem] text-sm leading-7 text-[#5A7059]"
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {preview}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {product.priceOptions.map((option) => {
                      const saleInfo = getChocolateSalePrice(
                        option.price,
                        product.name,
                      );
                      return (
                        <span
                          key={option.quantity}
                          className="rounded-full bg-[#F0FAF3] px-3 py-1.5 text-xs font-semibold text-[#1B4332]"
                        >
                          {option.quantity}:
                          {saleInfo.isOnSale ? (
                            <>
                              <span className="line-through text-red-500 mr-1 opacity-70">
                                Rs. {saleInfo.originalPrice}
                              </span>
                              Rs. {saleInfo.price}
                            </>
                          ) : (
                            <>Rs. {option.price}</>
                          )}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex min-h-[2.75rem] flex-wrap content-center items-center gap-2">
                    {product.ingredients.slice(0, 3).map((ingredient) => (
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
                      {(() => {
                        const saleInfo = getChocolateSalePrice(
                          startingPrice,
                          product.name,
                        );
                        if (saleInfo.isOnSale) {
                          return (
                            <>
                              <span className="text-sm line-through text-red-500 mr-2 opacity-70">
                                Rs. {saleInfo.originalPrice}
                              </span>
                              Rs. {saleInfo.price}
                            </>
                          );
                        }
                        return <>Rs. {startingPrice}</>;
                      })()}
                    </p>
                    {getChocolateSalePrice(startingPrice, product.name)
                      .isOnSale && (
                      <div className="mt-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                        {CHOCOLATE_SALE_BADGE}
                      </div>
                    )}
                  </div>
                  {(() => {
                    const defaultOption =
                      product.priceOptions.find(
                        (o) => o.price === startingPrice,
                      ) ?? product.priceOptions[0];
                    const variantSlug = defaultOption.quantity
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-");
                    const productSlug = product.name
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-");
                    return (
                      <ProductAddToCartButton
                        id={`${productSlug}-${variantSlug}`}
                        name={`${product.name} - ${defaultOption.quantity}`}
                        price={
                          getChocolateSalePrice(
                            defaultOption.price,
                            product.name,
                          ).price
                        }
                        category={product.category}
                        quantityLabel={defaultOption.quantity}
                        weightGrams={defaultOption.weightGrams}
                        slug={productSlug}
                        className="rounded-full bg-[#1B4332] px-5 py-2 min-w-[120px] text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F]"
                      />
                    );
                  })()}
                </div>
              </article>
            );
          })}
        </div>

        {/* Empty state */}
        {filteredProducts.length === 0 ? (
          <div className="mt-8 rounded-[32px] border border-dashed border-[#D4E8DA] bg-white px-6 py-12 text-center shadow-sm">
            <div className="mb-6">
              <NotFoundIllustration />
            </div>
            <h2 className="text-xl font-bold text-[#1B4332]">
              Bhagi could not find the item you have searched for
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#7A9580]">
              It seems like it&apos;s not ready yet. Would you like to search
              our catalogue quick?
            </p>
            <Button
              asChild
              className="mt-8 rounded-full bg-[#E07B00] px-8 py-6 text-sm font-bold text-white hover:bg-[#c96f00]"
            >
              <Link href="/products">Explore Full Catalogue</Link>
            </Button>
          </div>
        ) : null}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-10">
            <Pagination>
              <PaginationContent>
                {/* Previous */}
                <PaginationItem>
                  <PaginationPrevious
                    href={buildHref(rawQuery, safePage - 1)}
                    aria-disabled={safePage === 1}
                    className={
                      safePage === 1 ? "pointer-events-none opacity-40" : ""
                    }
                  />
                </PaginationItem>

                {/* Page numbers */}
                {pageNumbers.map((page, idx) =>
                  page === "ellipsis" ? (
                    <PaginationItem key={`ellipsis-${idx}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={page}>
                      <PaginationLink
                        href={buildHref(rawQuery, page)}
                        isActive={page === safePage}
                        className={
                          page === safePage
                            ? "border-[#1B4332] bg-[#1B4332] text-white hover:bg-[#2D6A4F] hover:text-white"
                            : "hover:bg-[#F0FAF3] hover:text-[#1B4332]"
                        }
                      >
                        {page}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}

                {/* Next */}
                <PaginationItem>
                  <PaginationNext
                    href={buildHref(rawQuery, safePage + 1)}
                    aria-disabled={safePage === totalPages}
                    className={
                      safePage === totalPages
                        ? "pointer-events-none opacity-40"
                        : ""
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>

            <p className="mt-3 text-center text-xs text-[#7A9580]">
              Page {safePage} of {totalPages} &middot; {filteredProducts.length}{" "}
              products total
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
