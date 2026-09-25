"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { foodMenu, type Dish } from "@/data/food-menu";
import { DishCard } from "@/components/food/DishCard";
import { CartSheet } from "@/components/food/CartSheet";

const ITEMS_PER_PAGE = 10;

// ── Meat type derivation ────────────────────────────────────────────────────
type MeatType = "all" | "chicken" | "mutton" | "prawns" | "egg" | "veg";

function getMeatType(dish: Dish): MeatType {
  if (dish.dietType === "veg") return "veg";
  const haystack = (dish.id + " " + dish.name).toLowerCase();
  if (haystack.includes("mutton")) return "mutton";
  if (haystack.includes("prawn") || haystack.includes("seafood")) return "prawns";
  if (haystack.includes("egg") || haystack.includes("omelette")) return "egg";
  if (haystack.includes("chicken")) return "chicken";
  return "chicken"; // default non-veg
}

const MEAT_FILTERS: { label: string; value: MeatType; emoji: string }[] = [
  { label: "All Meats", value: "all",     emoji: "🍽️" },
  { label: "Chicken",   value: "chicken", emoji: "🍗" },
  { label: "Mutton",    value: "mutton",  emoji: "🥩" },
  { label: "Prawns",    value: "prawns",  emoji: "🦐" },
  { label: "Egg",       value: "egg",     emoji: "🍳" },
  { label: "Veg",       value: "veg",     emoji: "🥦" },
];

const CATEGORY_FILTERS = [
  { label: "All Types",         value: "all" },
  { label: "Starters & Fries",  value: "Starters & Fry Items" },
  { label: "Pulavs",            value: "Pulavs" },
  { label: "Curries & Gravies", value: "Curries & Gravies" },
  { label: "Combos",            value: "Combos" },
];

function scrollTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export default function AllFoodItemsPage() {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [meat, setMeat]         = useState<MeatType>("all");
  const [category, setCategory] = useState("all");
  const [page, setPage]         = useState(1);

  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  // Reset page whenever filters change
  useEffect(() => { setPage(1); }, [meat, category]);

  const filtered = useMemo(() =>
    foodMenu.filter((d) => {
      const meatOk     = meat     === "all" || getMeatType(d) === meat;
      const categoryOk = category === "all" || d.category     === category;
      return meatOk && categoryOk;
    }),
    [meat, category]
  );

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE);
  const paginated  = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const pillBase    = "rounded-full px-4 py-1.5 text-xs font-semibold transition whitespace-nowrap";
  const pillActive  = "bg-[#E23744] text-white shadow-sm";
  const pillInactive = "bg-white text-[#282C3F] shadow-sm hover:bg-[#FFF0F1] hover:text-[#E23744]";

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-32 font-sans">

      {/* ── Hero ── */}
      <div className="bg-[#1A0A0A] px-4 py-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E23744]">Ready to Eat</p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-white">All Items 🍽️</h1>
        <p className="mt-1 text-xs text-[#AAAAAA]">
          {foodMenu.length} dishes — order before 11 AM for lunch · 6 PM for dinner
        </p>
      </div>

      <div className="site-container pt-5">

        {/* ── Breadcrumb ── */}
        <div className="mb-5 flex items-center gap-2">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#E23744] transition hover:text-[#c41e2e]"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Full Menu
          </button>
          <span className="text-[#CCCCCC]">/</span>
          <span className="text-xs font-semibold text-[#282C3F]">All Items</span>
        </div>

        {/* ── Filter Row 1: Meat Type ── */}
        <div className="mb-1">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[#93959F]">
            Meat Type
          </p>
          <div className="flex flex-wrap gap-2">
            {MEAT_FILTERS.map((m) => (
              <button
                key={m.value}
                onClick={() => setMeat(m.value)}
                className={`${pillBase} ${meat === m.value ? pillActive : pillInactive}`}
              >
                {m.emoji} {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Divider ── */}
        <div className="my-4 border-t border-[#EFEFEF]" />

        {/* ── Filter Row 2: Category ── */}
        <div className="mb-5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-[#93959F]">
            Category
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORY_FILTERS.map((c) => (
              <button
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`${pillBase} ${category === c.value ? pillActive : pillInactive}`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Result count ── */}
        <p className="mb-3 text-xs text-[#93959F]">
          {filtered.length === 0
            ? "No dishes match your filters"
            : `Showing ${(page - 1) * ITEMS_PER_PAGE + 1}–${Math.min(page * ITEMS_PER_PAGE, filtered.length)} of ${filtered.length} item${filtered.length !== 1 ? "s" : ""}`}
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
            <p className="mt-1 text-xs text-[#93959F]">Try a different filter combination</p>
          </div>
        )}

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              onClick={() => { setPage((p) => p - 1); scrollTop(); }}
              disabled={page === 1}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E8E8] bg-white text-[#282C3F] transition hover:border-[#E23744] hover:text-[#E23744] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                onClick={() => { setPage(n); scrollTop(); }}
                className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition ${
                  n === page
                    ? "bg-[#E23744] text-white shadow"
                    : "border border-[#E8E8E8] bg-white text-[#282C3F] hover:border-[#E23744] hover:text-[#E23744]"
                }`}
              >
                {n}
              </button>
            ))}

            <button
              onClick={() => { setPage((p) => p + 1); scrollTop(); }}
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
