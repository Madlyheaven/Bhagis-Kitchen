"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { foodMenu } from "@/data/food-menu";
import { DishCard } from "@/components/food/DishCard";
import { CartSheet } from "@/components/food/CartSheet";

const ITEMS_PER_PAGE = 10;

const CATEGORIES = [
  { label: "All", value: "all" },
  { label: "Starters & Fry Items", value: "Starters & Fry Items" },
  { label: "Pulavs", value: "Pulavs" },
  { label: "Curries & Gravies", value: "Curries & Gravies" },
  { label: "Combos", value: "Combos" },
];

export default function AllFoodItemsPage() {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(1);

  // Listen for cart open event from navbar
  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  // Reset to page 1 when category changes
  useEffect(() => {
    setPage(1);
  }, [selectedCategory]);

  const filtered =
    selectedCategory === "all"
      ? foodMenu
      : foodMenu.filter((d) => d.category === selectedCategory);

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated = filtered.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-32 font-sans">

      {/* ── Hero ── */}
      <div className="bg-[#1A0A0A] px-4 py-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E23744]">
          Ready to Eat
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-white">
          All Items 🍽️
        </h1>
        <p className="mt-1 text-xs text-[#AAAAAA]">
          {foodMenu.length} dishes — order before 11 AM for lunch · 6 PM for dinner
        </p>
      </div>

      <div className="site-container pt-5">

        {/* ── Breadcrumb ── */}
        <div className="mb-4 flex items-center gap-2">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#E23744] transition hover:text-[#c41e2e]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Full Menu
          </button>
          <span className="text-[#CCCCCC]">/</span>
          <span className="text-xs font-semibold text-[#282C3F]">All Items</span>
        </div>

        {/* ── Category filter pills ── */}
        <div className="mb-5 flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                selectedCategory === cat.value
                  ? "bg-[#E23744] text-white shadow-sm"
                  : "bg-white text-[#282C3F] shadow-sm hover:bg-[#FFF0F1] hover:text-[#E23744]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* ── Count ── */}
        <p className="mb-3 text-xs text-[#93959F]">
          Showing {(page - 1) * ITEMS_PER_PAGE + 1}–
          {Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} items
        </p>

        {/* ── Dish grid ── */}
        {paginated.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {paginated.map((dish) => (
              <DishCard key={dish.id} dish={dish} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white py-12 text-center shadow-sm">
            <p className="text-4xl">🍽️</p>
            <p className="mt-3 text-sm font-semibold text-[#282C3F]">No dishes found</p>
          </div>
        )}

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            {/* Prev */}
            <button
              onClick={() => { setPage((p) => p - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              disabled={page === 1}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E8E8] bg-white text-[#282C3F] transition hover:border-[#E23744] hover:text-[#E23744] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Page numbers */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => { setPage(n); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                  n === page
                    ? "bg-[#E23744] text-white shadow"
                    : "border border-[#E8E8E8] bg-white text-[#282C3F] hover:border-[#E23744] hover:text-[#E23744]"
                }`}
              >
                {n}
              </button>
            ))}

            {/* Next */}
            <button
              onClick={() => { setPage((p) => p + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              disabled={page === totalPages}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E8E8] bg-white text-[#282C3F] transition hover:border-[#E23744] hover:text-[#E23744] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
