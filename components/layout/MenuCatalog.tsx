"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpenText,
  Check,
  ChefHat,
  Flower2,
  Leaf,
  Sparkles,
  X,
} from "lucide-react";
import {
  categoryEmoji,
  foodCategories,
  foodMenu,
  getComboReferencePrice,
  getDishSavings,
  type Dish,
  type DishCategory,
} from "@/data/food-menu";
import { ComboContents } from "@/components/food/ComboContents";
import {
  getAllProductContent,
  getProductHref,
  type ProductContentEntry,
} from "@/lib/product-content";
import { useAppMode } from "@/lib/app-mode";
import { useCart } from "@/components/store/CartProvider";

const shelfCategoryOrder = [
  "Sugar Free Sweets",
  "Dry Fruit Snacks",
  "Chocolates",
  "Non Veg Pickles",
  "Hair Oils",
];

const categoryIntroductions: Record<string, string> = {
  "Starters & Fry Items":
    "Bold Andhra-style favourites, cooked fresh with aromatic spices.",
  Pulavs: "Fragrant rice, slow-cooked masalas and generous portions.",
  "Curries & Gravies":
    "Comforting gravies made for sharing with rice, pulav or roti.",
  Combos: "Thoughtfully paired meals for an effortless complete order.",
  "Sugar Free Sweets":
    "Traditional sweets made with wholesome ingredients and no refined sugar.",
  "Dry Fruit Snacks":
    "Premium nuts, seeds and house-made savoury blends for mindful snacking.",
  Chocolates: "Handcrafted chocolate treats for gifting and indulgence.",
  "Non Veg Pickles":
    "Deeply spiced Andhra-style pickles prepared in small batches.",
  "Hair Oils":
    "Traditional care blends made with thoughtfully chosen botanicals.",
};

const shelfProducts = getAllProductContent();

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(price);

const categoryId = (category: string) =>
  `menu-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

function FoodPriceRows({ dish }: { dish: Dish }) {
  if (dish.variants?.length) {
    return (
      <div className="mt-3 space-y-1.5">
        {dish.variants.map((variant) => {
          const bonelessPrice =
            dish.bonelessPricing?.variantBonelessPrices?.[variant.label];
          const originalPrice =
            "originalPrice" in variant ? variant.originalPrice : undefined;

          return (
            <div
              key={variant.label}
              className="flex items-baseline justify-between gap-3 text-[11px]"
            >
              <span className="min-w-0 text-[#696969]">
                <span className="font-semibold text-[#1C1C1C]">
                  {variant.label}
                </span>
                {variant.serves ? ` · ${variant.serves}` : ""}
                {bonelessPrice
                  ? ` · Boneless ₹${formatPrice(bonelessPrice)}`
                  : ""}
              </span>
              <span className="shrink-0 font-bold text-[#C62835]">
                {originalPrice ? (
                  <span className="mr-1.5 font-normal text-[#A7A7A7] line-through">
                    ₹{formatPrice(originalPrice)}
                  </span>
                ) : null}
                ₹{formatPrice(variant.price)}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  const originalPrice = getComboReferencePrice(dish);
  const savings = getDishSavings(dish);

  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
      <span className="font-bold text-[#C62835]">
        {originalPrice && originalPrice > dish.price ? (
          <span className="mr-1.5 font-normal text-[#A7A7A7] line-through">
            ₹{formatPrice(originalPrice)}
          </span>
        ) : null}
        {dish.servingQty ? `${dish.servingQty} · ` : ""}₹
        {formatPrice(dish.price)}
      </span>
      {savings > 0 ? (
        <span className="rounded-full bg-[#EAF7ED] px-2 py-0.5 text-[9px] font-black text-[#287D40]">
          Save ₹{formatPrice(savings)}
        </span>
      ) : null}
      {dish.pricePerKg ? (
        <span className="text-[#696969]">
          1 kg · ₹{formatPrice(dish.pricePerKg)}
        </span>
      ) : null}
      {dish.bonelessPricing ? (
        <span className="text-[#696969]">
          Boneless · ₹{formatPrice(dish.bonelessPricing.bonelessPrice)}
          {dish.bonelessPricing.bonelessPricePerKg
            ? ` · ₹${formatPrice(dish.bonelessPricing.bonelessPricePerKg)}/kg`
            : ""}
        </span>
      ) : null}
    </div>
  );
}

function FoodMenuItem({
  dish,
  onNavigate,
}: {
  dish: Dish;
  onNavigate: () => void;
}) {
  const badge = dish.isChefSpecial
    ? "Chef special"
    : dish.isMustTry
      ? "Must try"
      : dish.isPopular
        ? "Popular"
        : dish.isPremium
          ? "Premium"
          : null;

  return (
    <Link
      href={`/food/${dish.id}`}
      onClick={onNavigate}
      className="group block border-b border-[#F0DFE0] py-5 last:border-b-0 md:px-1"
    >
      <div className="flex items-start gap-3">
        <span className="mt-1 text-2xl" aria-hidden="true">
          {dish.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center border ${
                  dish.dietType === "veg"
                    ? "border-[#18864B]"
                    : "border-[#C62835]"
                }`}
                aria-label={
                  dish.dietType === "veg" ? "Vegetarian" : "Non-vegetarian"
                }
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    dish.dietType === "veg" ? "bg-[#18864B]" : "bg-[#C62835]"
                  }`}
                />
              </span>
              <h3 className="font-serif text-[17px] font-bold leading-tight text-[#231719] transition-colors group-hover:text-[#C62835]">
                {dish.name}
              </h3>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#C7A3A6] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#C62835]" />
          </div>
          {badge ? (
            <span className="mt-1.5 inline-flex rounded-full bg-[#FFF0F1] px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.13em] text-[#C62835]">
              {badge}
            </span>
          ) : null}
          <FoodPriceRows dish={dish} />
          {dish.comboItems?.length ? (
            <ComboContents
              items={dish.comboItems}
              serves={dish.comboServes}
              variant="menu"
            />
          ) : null}
        </div>
      </div>
    </Link>
  );
}

function ShelfMenuItem({
  product,
  onNavigate,
}: {
  product: ProductContentEntry;
  onNavigate: () => void;
}) {
  return (
    <Link
      href={getProductHref(product.name)}
      onClick={onNavigate}
      className="group block border-b border-[#DFE9E2] py-5 last:border-b-0 md:px-1"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#ECF5EF] text-[#2D6A4F]">
          <Leaf className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-serif text-[17px] font-bold leading-tight text-[#17231D] transition-colors group-hover:text-[#2D6A4F]">
              {product.name}
            </h3>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9BB4A2] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#2D6A4F]" />
          </div>
          {product.isTrending ? (
            <span className="mt-1.5 inline-flex rounded-full bg-[#EDF7F0] px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.13em] text-[#2D6A4F]">
              Customer favourite
            </span>
          ) : null}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.priceOptions.map((option) => (
              <span
                key={`${option.quantity}-${option.price}`}
                className="rounded-full border border-[#D4E4D8] bg-[#F7FAF8] px-2.5 py-1 text-[10px] text-[#52685A]"
              >
                {option.quantity}{" "}
                <strong className="ml-1 text-[#1B4332]">
                  ₹{formatPrice(option.price)}
                </strong>
              </span>
            ))}
          </div>
        </div>
      </div>
    </Link>
  );
}

function ChapterDivider({ isRedZone }: { isRedZone: boolean }) {
  return (
    <motion.div
      aria-hidden="true"
      className="my-6 flex items-center gap-3 sm:my-8 sm:gap-4"
      initial={{ opacity: 0, scaleX: 0.92 }}
      animate={{ opacity: 1, scaleX: 1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <span
        className={`h-px flex-1 bg-gradient-to-r from-transparent ${
          isRedZone ? "to-[#E6A8AD]" : "to-[#A9C9B2]"
        }`}
      />
      <span
        className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border bg-white shadow-sm ${
          isRedZone
            ? "border-[#E9B3B7] text-[#D62E3C]"
            : "border-[#B9D4C0] text-[#2D6A4F]"
        }`}
      >
        <span
          className={`absolute -inset-1 rounded-full border opacity-50 ${
            isRedZone ? "border-[#F4D7D9]" : "border-[#DCEADF]"
          }`}
        />
        {isRedZone ? (
          <Flower2 className="h-4 w-4" strokeWidth={1.8} />
        ) : (
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.9} />
        )}
      </span>
      <span
        className={`h-px flex-1 bg-gradient-to-l from-transparent ${
          isRedZone ? "to-[#E6A8AD]" : "to-[#A9C9B2]"
        }`}
      />
    </motion.div>
  );
}

export function MenuCatalog() {
  const [open, setOpen] = useState(false);
  const { isRedZone } = useAppMode();
  const { isCartOpen } = useCart();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const shelfGroups = useMemo(
    () =>
      shelfCategoryOrder
        .map((category) => ({
          category,
          items: shelfProducts.filter(
            (product) => product.category === category,
          ),
        }))
        .filter((group) => group.items.length > 0),
    [],
  );

  const foodGroups = useMemo(
    () =>
      foodCategories.map((category) => ({
        category,
        items: foodMenu.filter((dish) => dish.category === category),
      })),
    [],
  );

  const groups = isRedZone ? foodGroups : shelfGroups;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const scrollToCategory = (category: string) => {
    const target = scrollRef.current?.querySelector<HTMLElement>(
      `#${categoryId(category)}`,
    );
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <AnimatePresence>
        {!isCartOpen && !open ? (
          <motion.button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            className={`fixed bottom-20 right-4 z-50 flex h-14 w-14 flex-col items-center justify-center rounded-full border text-white shadow-[0_12px_30px_rgba(0,0,0,0.24)] transition-shadow hover:shadow-[0_15px_34px_rgba(0,0,0,0.3)] sm:bottom-24 sm:right-6 sm:h-16 sm:w-16 ${
              isRedZone
                ? "border-[#FFB1B7] bg-gradient-to-br from-[#FF5A65] to-[#B91625]"
                : "border-[#8EC5A1] bg-gradient-to-br from-[#40916C] to-[#123C2B]"
            }`}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, y: [0, -5, 0] }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{
              y: {
                duration: 3.2,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.35,
              },
              scale: { type: "spring", stiffness: 260, damping: 20 },
              opacity: { duration: 0.2 },
            }}
            aria-label="Open menu catalog"
          >
            <span className="absolute inset-1 rounded-full border border-white/25" />
            <BookOpenText className="relative h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            <span className="relative mt-0.5 font-serif text-[8px] font-black tracking-[0.18em] sm:text-[9px]">
              MENU
            </span>
          </motion.button>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-[100] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onMouseDown={closeMenu}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="menu-catalog-title"
              className={`flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-t-[30px] border shadow-[0_28px_90px_rgba(0,0,0,0.35)] sm:h-auto sm:max-h-[92vh] sm:rounded-[32px] ${
                isRedZone
                  ? "border-[#F1C7CA] bg-[#FFFDFC]"
                  : "border-[#CFE0D4] bg-[#FFFEF9]"
              }`}
              initial={{ opacity: 0, y: 48, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 32, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              onMouseDown={(event) => event.stopPropagation()}
            >
              <header
                className={`relative shrink-0 overflow-hidden border-b px-5 pb-5 pt-5 sm:px-8 sm:pb-6 sm:pt-7 ${
                  isRedZone
                    ? "border-[#F0D5D7] bg-[radial-gradient(circle_at_90%_10%,#FFE5E7_0,transparent_32%),linear-gradient(135deg,#FFF8F8,#FFFFFF)]"
                    : "border-[#D9E7DD] bg-[radial-gradient(circle_at_90%_10%,#DDF1E3_0,transparent_32%),linear-gradient(135deg,#F7FBF8,#FFFFFF)]"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 sm:h-16 sm:w-16">
                      <Image
                        src="/images/brand/logo.png"
                        alt="Bhagi's Kitchen"
                        fill
                        className="object-contain p-1"
                        priority
                      />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-[9px] font-black uppercase tracking-[0.24em] ${
                          isRedZone ? "text-[#C62835]" : "text-[#2D6A4F]"
                        }`}
                      >
                        Bhagi&apos;s Kitchen presents
                      </p>
                      <h2
                        id="menu-catalog-title"
                        className="mt-1 font-serif text-2xl font-bold leading-none text-[#21191A] sm:text-4xl"
                      >
                        The{" "}
                        <span
                          className={
                            isRedZone
                              ? "italic text-[#C62835]"
                              : "italic text-[#2D6A4F]"
                          }
                        >
                          Menu
                        </span>
                      </h2>
                      <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-[#766B6C] sm:text-xs">
                        {isRedZone ? "Pulavs & Curries" : "Shelf Collection"}
                      </p>
                    </div>
                  </div>

                  <button
                    ref={closeRef}
                    type="button"
                    onClick={closeMenu}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-white shadow-sm transition hover:rotate-90 ${
                      isRedZone
                        ? "border-[#F0C9CC] text-[#C62835]"
                        : "border-[#CCE0D2] text-[#1B4332]"
                    }`}
                    aria-label="Close menu"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {groups.map((group) => (
                    <button
                      key={group.category}
                      type="button"
                      onClick={() => scrollToCategory(group.category)}
                      className={`shrink-0 rounded-full border bg-white px-3.5 py-2 text-[10px] font-bold transition sm:text-[11px] ${
                        isRedZone
                          ? "border-[#EAC7CA] text-[#8C2530] hover:border-[#C62835] hover:bg-[#FFF0F1]"
                          : "border-[#CDE0D2] text-[#28583E] hover:border-[#2D6A4F] hover:bg-[#EDF7F0]"
                      }`}
                    >
                      {isRedZone
                        ? categoryEmoji[group.category as DishCategory]
                        : "✦"}{" "}
                      {group.category}
                    </button>
                  ))}
                </div>
              </header>

              <div
                ref={scrollRef}
                className={`min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 sm:py-8 ${
                  isRedZone
                    ? "bg-[linear-gradient(180deg,#FFFDFC,#FFF8F7)]"
                    : "bg-[linear-gradient(180deg,#FFFEF9,#F7FAF7)]"
                }`}
              >
                <div className="mx-auto max-w-5xl">
                  {groups.map((group, categoryIndex) => (
                    <div key={group.category}>
                      <motion.section
                        id={categoryId(group.category)}
                        className="scroll-mt-4"
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 0.06 + categoryIndex * 0.04,
                          duration: 0.35,
                        }}
                      >
                      <div
                        className={`flex items-end justify-between gap-4 border-b pb-4 ${
                          isRedZone ? "border-[#E9C8CB]" : "border-[#CFE0D4]"
                        }`}
                      >
                        <div>
                          <p
                            className={`text-[9px] font-black uppercase tracking-[0.22em] ${
                              isRedZone ? "text-[#C62835]" : "text-[#2D6A4F]"
                            }`}
                          >
                            Chapter {String(categoryIndex + 1).padStart(2, "0")}
                          </p>
                          <h3 className="mt-1 flex items-center gap-2 font-serif text-2xl font-bold text-[#21191A] sm:text-3xl">
                            <span aria-hidden="true">
                              {isRedZone
                                ? categoryEmoji[group.category as DishCategory]
                                : "✦"}
                            </span>
                            {group.category}
                          </h3>
                          <p className="mt-2 max-w-2xl text-[11px] leading-5 text-[#766B6C] sm:text-xs">
                            {categoryIntroductions[group.category]}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-[0.12em] ${
                            isRedZone
                              ? "bg-[#FFF0F1] text-[#C62835]"
                              : "bg-[#EAF5ED] text-[#2D6A4F]"
                          }`}
                        >
                          {group.items.length} items
                        </span>
                      </div>

                        <div className="mt-2 grid gap-x-10 md:grid-cols-2">
                          {isRedZone
                            ? (group.items as Dish[]).map((dish) => (
                                <FoodMenuItem
                                  key={dish.id}
                                  dish={dish}
                                  onNavigate={closeMenu}
                                />
                              ))
                            : (group.items as ProductContentEntry[]).map(
                                (product) => (
                                  <ShelfMenuItem
                                    key={product.name}
                                    product={product}
                                    onNavigate={closeMenu}
                                  />
                                ),
                              )}
                        </div>
                      </motion.section>

                      {categoryIndex < groups.length - 1 ? (
                        <ChapterDivider isRedZone={isRedZone} />
                      ) : null}
                    </div>
                  ))}
                </div>

                <div
                  className={`mx-auto mt-14 max-w-5xl rounded-2xl border px-5 py-6 text-center sm:px-8 ${
                    isRedZone
                      ? "border-[#F0C9CC] bg-[#FFF2F3]"
                      : "border-[#CEE0D3] bg-[#EDF7F0]"
                  }`}
                >
                  <Sparkles
                    className={`mx-auto h-5 w-5 ${isRedZone ? "text-[#C62835]" : "text-[#2D6A4F]"}`}
                  />
                  <p className="mt-2 font-serif text-lg font-bold text-[#21191A]">
                    Made with the warmth of Bhagi&apos;s Kitchen
                  </p>
                  <p className="mx-auto mt-1 max-w-lg text-[11px] leading-5 text-[#766B6C]">
                    Prices and availability are shown from our current
                    catalogue. Open any item for complete details and ordering
                    options.
                  </p>
                  <div className="mt-3 flex items-center justify-center gap-2 text-[9px] font-black uppercase tracking-[0.15em] text-[#766B6C]">
                    <Check className="h-3.5 w-3.5" /> Fresh ingredients
                    <span>·</span>
                    <ChefHat className="h-3.5 w-3.5" /> Homemade care
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
