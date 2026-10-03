"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

function scrollTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Main page ─────────────────────────────────────────────────────────────
export default function AllFoodItemsPage() {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedMeats, setSelectedMeats] = useState<Set<MeatType>>(new Set());
  const [selectedCats, setSelectedCats] = useState<Set<DishCategory>>(
    new Set(),
  );
  const [page, setPage] = useState(1);

  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  const filtered = useMemo(
    () =>
      foodMenu.filter((d) => {
        const meatOk =
          selectedMeats.size === 0 || selectedMeats.has(getMeatType(d));
        const catOk = selectedCats.size === 0 || selectedCats.has(d.category);
        return meatOk && catOk;
      }),
    [selectedMeats, selectedCats],
  );

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = filtered.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE,
  );

  function toggleMeat(v: MeatType) {
    setPage(1);
    setSelectedMeats((prev) => {
      const next = new Set(prev);
      if (next.has(v)) next.delete(v);
      else next.add(v);
      return next;
    });
  }

  function toggleCat(v: DishCategory) {
    setPage(1);
    setSelectedCats((prev) => {
      const next = new Set(prev);
      if (next.has(v)) next.delete(v);
      else next.add(v);
      return next;
    });
  }

  function clearAll() {
    setPage(1);
    setSelectedMeats(new Set());
    setSelectedCats(new Set());
  }

  const hasFilters = selectedMeats.size > 0 || selectedCats.size > 0;

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-32 font-sans">
      {/* ── Hero ── */}
      <div className="border-b border-[#E9E9EB] bg-white px-4 py-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E23744]">
          Pulavs & Curries
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#1C1C1C]">All Items 🍽️</h1>
        <p className="mt-1 text-xs text-[#696969]">
          {foodMenu.length} dishes — order before 10 AM for lunch · 5 PM for
          dinner
        </p>
      </div>

      <div className="site-container pt-5">
        {/* ── Breadcrumb ── */}
        <div className="mb-5 flex items-center gap-2">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#E23744] transition hover:text-[#C62835]"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Back To Home
          </button>
        </div>

        {/* ── Offer progress bar ── */}
        <OfferProgressBar store="food" className="mb-5" collapsible />

        {/* ── Filter bar ── */}
        <div className="mb-5 flex flex-wrap items-center gap-3">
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
            onToggle={toggleCat}
          />
          {hasFilters && (
            <button
              onClick={clearAll}
              className="text-xs font-semibold text-[#696969] underline underline-offset-2 transition hover:text-[#E23744]"
            >
              Clear all
            </button>
          )}
        </div>

        {/* ── Result count ── */}
        <p className="mb-3 text-xs text-[#9A9A9A]">
          {filtered.length === 0
            ? "No dishes match your filters"
            : `Showing ${(page - 1) * ITEMS_PER_PAGE + 1}–${Math.min(page * ITEMS_PER_PAGE, filtered.length)} of ${filtered.length} item${filtered.length !== 1 ? "s" : ""}`}
        </p>

        {/* ── Dish grid ── */}
        {paginated.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5 xl:grid-cols-5">
            {paginated.map((dish) => (
              <DishCard key={dish.id} dish={dish} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white py-12 text-center shadow-sm">
            <p className="text-4xl">🍽️</p>
            <p className="mt-3 text-sm font-semibold text-[#1C1C1C]">
              No dishes found
            </p>
            <p className="mt-1 text-xs text-[#9A9A9A]">
              Try a different filter combination
            </p>
          </div>
        )}

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              onClick={() => {
                setPage((p) => p - 1);
                scrollTop();
              }}
              disabled={page === 1}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E9EB] bg-white text-[#1C1C1C] transition hover:border-[#E23744] hover:text-[#E23744] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => {
                  setPage(n);
                  scrollTop();
                }}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                  n === page
                    ? "bg-[#E23744] text-white shadow"
                    : "border border-[#E9E9EB] bg-white text-[#1C1C1C] hover:border-[#E23744] hover:text-[#E23744]"
                }`}
              >
                {n}
              </button>
            ))}

            <button
              onClick={() => {
                setPage((p) => p + 1);
                scrollTop();
              }}
              disabled={page === totalPages}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E9EB] bg-white text-[#1C1C1C] transition hover:border-[#E23744] hover:text-[#E23744] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <p className="mt-3 text-center text-xs font-medium text-[#8A7E80]">
          {totalPages === 0
            ? "0 pages · 0 products total"
            : `Page ${page} of ${totalPages} · ${filtered.length} products total`}
        </p>
      </div>

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
