"use client";

import { Fragment, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, ChevronLeft, Leaf } from "lucide-react";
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
import { getChocolateSalePrice } from "@/lib/chocolate-sale";
import { NotFoundIllustration } from "@/components/layout/NotFoundIllustration";
import { getAllProductContent, getProductHref } from "@/lib/product-content";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { getShelfCategoryMeta } from "@/lib/shelf-categories";
import { useDropdownDismiss } from "@/components/shared/useDropdownDismiss";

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

function buildHref(query: string, page: number, categories: readonly string[]) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  categories.forEach((category) => params.append("category", category));
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/products${qs ? `?${qs}` : ""}`;
}

function resetPaginationScroll() {
  // Run before navigation so a shorter result page cannot clamp the viewport
  // to the footer while the catalogue height changes.
  window.scrollTo({ top: 0, behavior: "auto" });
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

  useDropdownDismiss(open, ref, setOpen);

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
  const selectedCategoryNames = searchParams
    .getAll("category")
    .filter((category) => CATEGORY_OPTIONS.includes(category));
  const selectedCategories = new Set(selectedCategoryNames);
  const rawQuery = searchParams.get("q")?.trim() ?? "";
  const query = rawQuery.toLowerCase();
  const hasInvalidCharacters =
    rawQuery.length > 0 && !validQueryPattern.test(rawQuery);
  const isAllProductsPage = pathname === "/products" && !rawQuery;
  const activeCategoryName =
    rawQuery ||
    (selectedCategoryNames.length === 1 ? selectedCategoryNames[0] : "");
  const categoryMeta = getShelfCategoryMeta(activeCategoryName);
  const pageTitle = categoryMeta
    ? categoryMeta.title
    : rawQuery
      ? rawQuery
      : selectedCategoryNames.length > 1
        ? "Selected Categories"
        : "All Products";
  const pageEyebrow = categoryMeta
    ? categoryMeta.eyebrow
    : selectedCategoryNames.length > 1
      ? "Your selection"
      : rawQuery
        ? "Shelf search"
        : "Shelf Collection";
  const pageDescription = categoryMeta
    ? categoryMeta.tagline
    : selectedCategoryNames.length > 1
      ? "Explore products from the shelf categories you selected."
      : rawQuery
        ? `Explore shelf products matching “${rawQuery}”.`
        : "Wholesome treats and handcrafted pantry favourites.";

  // When query changes, always reset to page 1
  const currentPage = hasInvalidCharacters
    ? 1
    : Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));

  const filteredProducts = (() => {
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
  })();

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
    const next = new Set(selectedCategories);
    if (next.has(category)) next.delete(category);
    else next.add(category);

    window.history.replaceState(
      null,
      "",
      buildHref(rawQuery, 1, Array.from(next)),
    );
  }

  return (
    <main className="bg-[#FFFDF7] py-4 sm:py-6">
      <div className="site-container">
        <button
          type="button"
          onClick={() => router.push("/")}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#2D6A4F] transition hover:text-[#1B4332]"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back To Home
        </button>

        <header className="relative mt-3 overflow-hidden rounded-2xl border border-[#D4E8DA] bg-[radial-gradient(circle_at_top,#EFF8F2_0,transparent_40%),linear-gradient(145deg,#FFFFFF,#F7FBF8)] px-4 py-5 text-center shadow-[0_10px_30px_rgba(27,67,50,0.07)] sm:py-6">
          <div className="pointer-events-none absolute -left-8 -top-12 h-28 w-28 rounded-full bg-[#40916C]/5" />
          <div className="pointer-events-none absolute -bottom-14 -right-7 h-32 w-32 rounded-full bg-[#DDA15E]/10" />

          <div className="relative mx-auto flex max-w-2xl flex-col items-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#CFE2D4] bg-white text-[#2D6A4F] shadow-sm">
              {categoryMeta ? (
                <span className="text-[10px] font-black tracking-[0.08em]">
                  {categoryMeta.badge}
                </span>
              ) : (
                <Leaf className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <p className="mt-2 text-[9px] font-black uppercase tracking-[0.24em] text-[#40916C]">
              {pageEyebrow}
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold leading-tight text-[#1A2614] sm:text-3xl">
              {pageTitle}
            </h1>
            <p className="mt-1 text-xs font-semibold text-[#5F7D68]">
              {pageDescription}
            </p>
          </div>
        </header>

        {/* Catalog status */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {isAllProductsPage ? (
              <CategoryDropdown
                selected={selectedCategories}
                onToggle={toggleCategory}
              />
            ) : null}
            {selectedCategories.size > 0 ? (
              <button
                type="button"
                onClick={() => {
                  window.history.replaceState(
                    null,
                    "",
                    buildHref(rawQuery, 1, []),
                  );
                }}
                className="text-xs font-semibold text-[#2D6A4F] underline underline-offset-2 transition hover:text-[#1B4332]"
              >
                Clear categories
              </button>
            ) : null}
          </div>
          <p className="text-xs text-[#7A9580]">
            {filteredProducts.length === 0
              ? "No products match your filters"
              : `${filteredProducts.length} product${filteredProducts.length === 1 ? "" : "s"} found`}
          </p>
        </div>

        {/* Product grid */}
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5 xl:grid-cols-5">
          {pageProducts.map((product, index) => {
            const startingPrice = Math.min(
              ...product.priceOptions.map((option) => option.price),
            );
            const preview = getProductPreview(product.description);
            const monogram = getProductMonogram(product.name);

            return (
              <Fragment key={product.name}>
                {index === 4 ? (
                  <div className="col-span-full my-1 sm:my-2">
                    <OfferProgressBar collapsible />
                  </div>
                ) : null}

                <article className="group relative flex flex-col rounded-lg border border-[#D4E8DA] bg-white p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#74C69D] hover:shadow-md">
                  {product.isTrending && (
                    <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-red-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white shadow-md animate-pulse">
                      🔥 Trending
                    </div>
                  )}

                  <Link
                    href={getProductHref(product.name)}
                    className="flex flex-1 flex-col gap-2"
                  >
                    {/* Monogram image */}
                    <div className="relative w-full aspect-square overflow-hidden rounded-xl">
                      <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-gradient-to-br from-[#F0FAF3] via-[#FFFDF7] to-[#D8F3DC] text-3xl font-black tracking-[0.12em] text-[#1B4332]">
                        {monogram || "BK"}
                      </div>
                    </div>

                    {/* Category + name + description */}
                    <div className="flex flex-col flex-1 gap-1.5">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#40916C]">
                        {product.category}
                      </p>
                      <h2 className="text-sm font-bold leading-tight text-[#1A2614] line-clamp-2">
                        {product.name}
                      </h2>
                      <p className="text-[11px] leading-snug text-[#7A9580] line-clamp-2 min-h-[32px]">
                        {preview}
                      </p>
                    </div>

                    {/* Price + Add to Cart */}
                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <div className="flex flex-col">
                        {(() => {
                          const saleInfo = getChocolateSalePrice(
                            startingPrice,
                            product.name,
                          );
                          return saleInfo.isOnSale ? (
                            <>
                              <span className="text-[10px] text-[#9A9A9A] line-through">
                                Rs. {saleInfo.originalPrice}
                              </span>
                              <span className="text-sm font-bold text-[#1A2614]">
                                Rs. {saleInfo.price}
                              </span>
                            </>
                          ) : (
                            <span className="text-sm font-bold text-[#1A2614]">
                              Rs. {startingPrice}
                            </span>
                          );
                        })()}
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
                            className="flex h-8 min-w-[72px] items-center justify-center rounded-full border-2 border-[#1B4332] bg-white text-[10px] font-bold text-[#1B4332] transition-all hover:bg-[#1B4332] hover:text-white active:scale-95"
                          />
                        );
                      })()}
                    </div>
                  </Link>
                </article>
              </Fragment>
            );
          })}

          {pageProducts.length > 0 && pageProducts.length <= 4 ? (
            <div className="col-span-full my-1 sm:my-2">
              <OfferProgressBar collapsible />
            </div>
          ) : null}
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
                    onClick={resetPaginationScroll}
                    href={buildHref(
                      rawQuery,
                      safePage - 1,
                      selectedCategoryNames,
                    )}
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
                        onClick={resetPaginationScroll}
                        href={buildHref(rawQuery, page, selectedCategoryNames)}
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
                    onClick={resetPaginationScroll}
                    href={buildHref(
                      rawQuery,
                      safePage + 1,
                      selectedCategoryNames,
                    )}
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
