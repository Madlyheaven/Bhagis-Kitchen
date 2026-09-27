"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Clock,
  Flame,
  X,
  Leaf,
} from "lucide-react";
import {
  foodMenu,
  categoryEmoji,
  type DishCategory,
  type Dish,
} from "@/data/food-menu";
import { FOOD_ADD_ONS, getAddOnCartItem, useFoodCart } from "@/lib/food/cart";
import { CartSheet } from "@/components/food/CartSheet";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";

const ITEMS_PER_PAGE = 7;

function scrollTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ─── Category metadata ────────────────────────────────────────────────────────
const categoryMeta: Record<
  DishCategory,
  {
    badge: string;
    title: string;
    description: string;
    cta: string;
    gradient: string;
    emoji: string;
    tagline: string;
  }
> = {
  "Starters & Fry Items": {
    badge: "🍗 Must Try",
    title: "Starters & Fry Items",
    description:
      "Ghee Roast Chicken Fry, Kaju Prawns Fry, Mutton Fry & more crispy delights. Starting ₹99.",
    cta: "Browse All Starters",
    gradient: "from-[#B71C2A] via-[#E23744] to-[#FFB300]",
    emoji: "🍗",
    tagline: "Crispy. Spicy. Irresistible.",
  },
  Pulavs: {
    badge: "🍚 Fan Favourite",
    title: "Freshly Made Pulavs",
    description:
      "Special Chicken Pulav, Kaju Prawns Pulav, Mutton Pulav — served Mini, Regular & Family.",
    cta: "Browse All Pulavs",
    gradient: "from-[#C62835] via-[#FF6F3C] to-[#FFB300]",
    emoji: "🍚",
    tagline: "Fluffy. Fragrant. Full of flavour.",
  },
  "Curries & Gravies": {
    badge: "🍛 Chef's Selection",
    title: "Rich Curries & Gravies",
    description:
      "Green Chicken, Guntur Chicken, Gongura Chicken & Mutton Curry — single serving, big flavours.",
    cta: "Browse All Curries",
    gradient: "from-[#7F1420] via-[#D32F2F] to-[#FF9800]",
    emoji: "🍛",
    tagline: "Bold spices, slow-cooked to perfection.",
  },
  Combos: {
    badge: "🎁 Best Value",
    title: "Combo Cravings",
    description:
      "Bagara Rice + Chicken Curry from ₹359.Bagara Rice + Mutton Curry from ₹549. Save more, eat more!",
    cta: "Browse All Combos",
    gradient: "from-[#1C1C1C] via-[#9D1723] to-[#E23744]",
    emoji: "🎁",
    tagline: "More food. More savings.",
  },
};

// ─── Veg / Non-veg indicator ──────────────────────────────────────────────────

function getProteinTag(name: string) {
  const lowerName = name.toLowerCase();
  if (lowerName.includes("chicken")) return "🐔 Chicken";
  if (lowerName.includes("mutton") || lowerName.includes("lamb"))
    return "🐐 Mutton";
  if (lowerName.includes("prawn")) return "🦐 Prawns";
  if (lowerName.includes("fish")) return "🐟 Fish";
  if (lowerName.includes("egg")) return "🥚 Egg";
  if (lowerName.includes("paneer")) return "🧀 Paneer";
  if (lowerName.includes("mushroom")) return "🍄 Mushroom";
  return null;
}

// ─── Dish card (same style as FoodZone) ─────────────────────────────────────
function DishCard({ dish }: { dish: Dish }) {
  const router = useRouter();
  const { items, addItem, removeOne } = useFoodCart();

  const qty = items
    .filter((i) => i.dish.id === dish.id)
    .reduce((sum, i) => sum + i.quantity, 0);
  const proteinTag = getProteinTag(dish.name);
  const hasVariants = dish.variants && dish.variants.length > 0;

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasVariants) {
      router.push(`/food/${dish.id}`);
    } else {
      addItem({ id: dish.id, dish, itemPrice: dish.price });
    }
  };

  const handleRemoveClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const firstMatch = items.find((i) => i.dish.id === dish.id);
    if (firstMatch) removeOne(firstMatch.id);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={() => router.push(`/food/${dish.id}`)}
      className="flex cursor-pointer flex-col gap-3 rounded-lg border border-[#E9E9EB] bg-white p-3 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#F0B4B9] hover:shadow-md"
    >
      <div className="relative w-full aspect-square overflow-hidden rounded-xl">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${dish.gradient} flex items-center justify-center text-6xl shadow-inner`}
        >
          {dish.emoji}
        </div>
      </div>

      <div className="flex flex-col flex-1 gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {proteinTag && (
            <span className="rounded-full bg-[#F0F8FF] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#0066CC]">
              {proteinTag}
            </span>
          )}
          {dish.isChefSpecial && (
            <span className="rounded-full bg-[#FFF5EF] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FF6B35]">
              👨‍🍳 Sp.
            </span>
          )}
          {dish.isMustTry && (
            <span className="rounded-full bg-[#FFFBEB] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#D97706]">
              ★ Must
            </span>
          )}
        </div>

        <h3 className="text-sm font-bold leading-tight text-[#1C1C1C] line-clamp-2">
          {dish.name}
        </h3>
        <p className="text-[11px] text-[#9A9A9A] line-clamp-2 mb-1 min-h-[32px]">
          {dish.description}
        </p>

        <div className="mt-auto pt-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#1C1C1C]">
              ₹ {dish.price}
            </span>
            {qty > 0 ? (
              <div className="flex h-8 w-[72px] items-center justify-between overflow-hidden rounded-md border-2 border-[#E23744] bg-[#E23744] shadow-sm">
                <button
                  type="button"
                  onClick={handleRemoveClick}
                  className="flex h-full w-6 items-center justify-center text-white transition-colors hover:bg-[#c41e2e] text-[12px] font-bold active:bg-[#a31926]"
                >
                  −
                </button>
                <span className="text-[11px] font-bold text-white flex-1 text-center">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={handleAddClick}
                  className="flex h-full w-6 items-center justify-center text-white transition-colors hover:bg-[#c41e2e] text-[12px] font-bold active:bg-[#a31926]"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddClick}
                className="flex h-8 w-[72px] items-center justify-center rounded-md border-2 border-[#E23744] bg-white text-[#E23744] shadow-sm transition-all hover:bg-[#E23744] hover:text-white active:scale-95"
              >
                <span className="text-[10px] font-bold">ADD</span>
              </button>
            )}
          </div>
          {qty > 0 && (
            <p className="text-right text-[10px] font-semibold text-[#E23744]">
              Tap to customise
            </p>
          )}
        </div>
      </div>
    </motion.article>
  );
}

// ─── Category Hero Banner ─────────────────────────────────────────────────────
function CategoryHero({ category }: { category: DishCategory }) {
  const meta = categoryMeta[category];
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  return (
    <section
      className="relative overflow-hidden bg-[#1C1C1C] text-white"
      onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        setTouchStartX(null);
      }}
    >
      <div className="relative w-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[440px] xl:min-h-[500px]">
        <div className={`absolute inset-0 bg-gradient-to-br ${meta.gradient}`}>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(255,231,185,0.16),transparent_60%)]" />
          <div className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-5xl opacity-20 sm:right-12 sm:text-6xl md:right-16 md:text-7xl lg:right-24 lg:text-8xl xl:right-28 xl:text-9xl select-none">
            {meta.emoji}
          </div>
        </div>

        <div className="absolute left-16 top-1/2 z-10 -translate-y-1/2 max-w-[18rem] space-y-3 sm:left-20 sm:max-w-sm sm:space-y-4 md:left-24 md:max-w-md lg:left-28 lg:max-w-lg lg:space-y-5 xl:left-32 xl:max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FFB300] sm:text-sm">
            {meta.badge}
          </p>
          <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-[2.8rem] lg:text-5xl xl:text-6xl">
            {meta.title}
          </h1>
          <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
            {meta.tagline}
          </p>
          <p className="text-[11px] leading-relaxed text-white/60 sm:text-xs">
            {meta.description}
          </p>
        </div>
      </div>
    </section>
  );
}

// ─── Main FoodCategoryPage ────────────────────────────────────────────────────

export function FoodCategoryPage({ category }: { category: DishCategory }) {
  const router = useRouter();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [page, setPage] = useState(1);

  const dishes = foodMenu.filter((d) => d.category === category);
  const totalPages = Math.ceil(dishes.length / ITEMS_PER_PAGE);
  const safePage = Math.min(page, Math.max(totalPages, 1));
  const pageStart = (safePage - 1) * ITEMS_PER_PAGE;
  const paginatedDishes = dishes.slice(pageStart, pageStart + ITEMS_PER_PAGE);

  // Listen for the navbar Cart button event
  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-32 font-sans">
      {/* ── Category Hero ── */}
      <CategoryHero category={category} />

      {/* ── Content ── */}
      <div className="site-container pt-6">
        {/* Breadcrumb / back */}
        <div className="mb-4 flex items-center gap-2">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-1.5 text-xs font-semibold text-[#E23744] transition hover:text-[#C62835]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Full Menu
          </button>
          <span className="text-[#E9E9EB]">/</span>
          <span className="text-xs font-semibold text-[#1C1C1C]">
            {categoryEmoji[category]} {category}
          </span>
        </div>

        {/* Offer progress bar */}
        <OfferProgressBar store="food" className="mb-4" />

        {/* Category heading */}
        <div className="mb-4 flex items-center gap-2">
          <span className="text-2xl">{categoryEmoji[category]}</span>
          <div>
            <h2 className="text-lg font-bold text-[#1C1C1C]">{category}</h2>
            <p className="text-xs text-[#9A9A9A]">
              Showing {pageStart + 1}–
              {Math.min(pageStart + ITEMS_PER_PAGE, dishes.length)} of{" "}
              {dishes.length} item{dishes.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Dish grid */}
        {dishes.length > 0 ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {paginatedDishes.map((dish) => (
              <DishCard key={dish.id} dish={dish} />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-white py-12 text-center shadow-sm">
            <p className="text-4xl">🍽️</p>
            <p className="mt-3 text-sm font-semibold text-[#1C1C1C]">
              No dishes in this category yet
            </p>
            <p className="mt-1 text-xs text-[#9A9A9A]">Check back soon!</p>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              type="button"
              aria-label="Previous page"
              onClick={() => {
                setPage((current) => current - 1);
                scrollTop();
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
                    setPage(pageNumber);
                    scrollTop();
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
                setPage((current) => current + 1);
                scrollTop();
              }}
              disabled={safePage === totalPages}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E9EB] bg-white text-[#1C1C1C] transition hover:border-[#E23744] hover:text-[#E23744] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Footer note */}
        <div className="mt-6 rounded-2xl bg-white p-5 text-center shadow-sm">
          <div className="flex items-center justify-center gap-2 text-sm text-[#696969]">
            <Leaf className="h-4 w-4 text-green-500" />
            <span>
              All curries served with pure love and utmost care. Call us to
              customise your order!
            </span>
          </div>
        </div>
      </div>

      {/* ── Cart sheet ── */}
      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
