"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Leaf } from "lucide-react";
import { foodMenu, type DishCategory } from "@/data/food-menu";
import { DishCard } from "@/components/food/DishCard";
import { CartSheet } from "@/components/food/CartSheet";
import {
  FilterDropdown,
  getMeatType,
  MEAT_OPTIONS,
  type MeatType,
} from "@/components/food/FoodFilters";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";

const ITEMS_PER_PAGE = 12;

const CATEGORY_OPTIONS: DishCategory[] = [
  "Starters & Fry Items",
  "Pulavs",
  "Curries & Gravies",
  "Combos",
];

function resetPaginationScroll() {
  // Reset synchronously before the shorter page replaces the current grid.
  // A smooth scroll can be clamped to the new document bottom as it collapses.
  window.scrollTo({ top: 0, behavior: "auto" });
}

function AllFoodItemsContent() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const selectedMeats = useMemo(
    () =>
      new Set(
        searchParams
          .getAll("meat")
          .filter((value): value is MeatType =>
            MEAT_OPTIONS.includes(value as MeatType),
          ),
      ),
    [searchParams],
  );
  const selectedCats = useMemo(
    () =>
      new Set(
        searchParams
          .getAll("category")
          .filter((value): value is DishCategory =>
            CATEGORY_OPTIONS.includes(value as DishCategory),
          ),
      ),
    [searchParams],
  );
  const [page, setPage] = useState(1);

  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  const filtered = useMemo(
    () =>
      foodMenu.filter((dish) => {
        const meatMatches =
          selectedMeats.size === 0 || selectedMeats.has(getMeatType(dish));
        const categoryMatches =
          selectedCats.size === 0 || selectedCats.has(dish.category);
        return meatMatches && categoryMatches;
      }),
    [selectedMeats, selectedCats],
  );

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const safePage = Math.min(page, Math.max(totalPages, 1));
  const pageStart = (safePage - 1) * ITEMS_PER_PAGE;
  const paginated = filtered.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  function replaceFilters(
    meats: ReadonlySet<MeatType>,
    categories: ReadonlySet<DishCategory>,
  ) {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("meat");
    params.delete("category");
    meats.forEach((value) => params.append("meat", value));
    categories.forEach((value) => params.append("category", value));
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${pathname}${query ? `?${query}` : ""}`,
    );
  }

  function toggleMeat(value: MeatType) {
    setPage(1);
    const next = new Set(selectedMeats);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    replaceFilters(next, selectedCats);
  }

  function toggleCategory(value: DishCategory) {
    setPage(1);
    const next = new Set(selectedCats);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    replaceFilters(selectedMeats, next);
  }

  function clearFilters() {
    setPage(1);
    replaceFilters(new Set(), new Set());
  }

  const hasFilters = selectedMeats.size > 0 || selectedCats.size > 0;

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-6 font-sans">
      <div className="border-b border-[#EEE3E4] bg-white">
        <div className="site-container py-3 sm:py-4">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#E23744] transition hover:text-[#C62835]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Back To Home
          </button>

          <header className="relative mt-3 overflow-hidden rounded-2xl border border-[#F0D8DA] bg-[radial-gradient(circle_at_top,#FFF3E2_0,transparent_38%),linear-gradient(145deg,#FFFFFF,#FFF7F7)] px-4 py-5 text-center shadow-[0_10px_30px_rgba(102,30,38,0.06)] sm:py-6">
            <div className="pointer-events-none absolute -left-8 -top-12 h-28 w-28 rounded-full bg-[#E23744]/5" />
            <div className="pointer-events-none absolute -bottom-14 -right-7 h-32 w-32 rounded-full bg-[#FFB300]/10" />
            <div className="relative mx-auto flex max-w-2xl flex-col items-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F2D3D5] bg-white text-xl shadow-sm">
                🍽️
              </span>
              <p className="mt-2 text-[9px] font-black uppercase tracking-[0.24em] text-[#E23744]">
                Full menu
              </p>
              <h1 className="mt-1 font-serif text-2xl font-bold leading-tight text-[#261A1B] sm:text-3xl">
                All Items
              </h1>
              <p className="mt-1 text-xs font-semibold text-[#8F4A51]">
                Everyone&apos;s favourites. One delicious menu.
              </p>
            </div>
          </header>
        </div>
      </div>

      <main className="site-container pt-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <FilterDropdown
              label="Meat Type"
              options={MEAT_OPTIONS}
              selected={selectedMeats}
              onToggle={toggleMeat}
            />
            <FilterDropdown
              label="Category"
              options={CATEGORY_OPTIONS}
              selected={selectedCats}
              onToggle={toggleCategory}
            />
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-[#696969] underline underline-offset-2 transition hover:text-[#E23744]"
              >
                Clear filters
              </button>
            ) : null}
          </div>

          <p className="text-[11px] text-[#8A7E80]">
            {filtered.length === 0
              ? "No dishes match these filters"
              : `Showing ${pageStart + 1}–${Math.min(
                  pageStart + ITEMS_PER_PAGE,
                  filtered.length,
                )} of ${filtered.length} items`}
          </p>
        </div>

        {paginated.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {paginated.slice(0, 4).map((dish) => (
              <DishCard key={dish.id} dish={dish} />
            ))}

            <div className="col-span-full my-1 sm:my-2">
              <OfferProgressBar store="food" collapsible />
            </div>

            {paginated.slice(4).map((dish) => (
              <DishCard key={dish.id} dish={dish} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#EFE5E6] bg-white py-10 text-center shadow-sm">
            <p className="text-4xl">🍽️</p>
            <p className="mt-3 text-sm font-semibold text-[#1C1C1C]">
              No dishes found
            </p>
            <p className="mt-1 text-xs text-[#9A9A9A]">
              Try another filter or clear your selections.
            </p>
          </div>
        )}

        {totalPages > 1 ? (
          <div className="mt-6 flex flex-col items-center gap-2">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                aria-label="Previous page"
                onClick={() => {
                  resetPaginationScroll();
                  setPage((current) => current - 1);
                }}
                disabled={safePage === 1}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E9EB] bg-white text-[#1C1C1C] transition hover:border-[#E23744] hover:text-[#E23744] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    aria-label={`Page ${pageNumber}`}
                    aria-current={pageNumber === safePage ? "page" : undefined}
                    onClick={() => {
                      resetPaginationScroll();
                      setPage(pageNumber);
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                      pageNumber === safePage
                        ? "bg-[#E23744] text-white shadow"
                        : "border border-[#E9E9EB] bg-white text-[#1C1C1C] hover:border-[#E23744] hover:text-[#E23744]"
                    }`}
                  >
                    {pageNumber}
                  </button>
                ),
              )}

              <button
                type="button"
                aria-label="Next page"
                onClick={() => {
                  resetPaginationScroll();
                  setPage((current) => current + 1);
                }}
                disabled={safePage === totalPages}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E9EB] bg-white text-[#1C1C1C] transition hover:border-[#E23744] hover:text-[#E23744] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11px] text-[#8A7E80]">
              Page {safePage} of {totalPages}
            </p>
          </div>
        ) : null}

        <div className="mt-5 rounded-2xl border border-[#EFE9EA] bg-white p-4 text-center shadow-sm">
          <div className="flex items-center justify-center gap-2 text-xs text-[#696969]">
            <Leaf className="h-4 w-4 shrink-0 text-green-500" />
            <span>
              Every dish is made with care. Call us to customise your order.
            </span>
          </div>
        </div>
      </main>

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}

export default function AllFoodItemsPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen bg-[#F8F8F8]"
          aria-label="Loading food catalogue"
        />
      }
    >
      <AllFoodItemsContent />
    </Suspense>
  );
}
