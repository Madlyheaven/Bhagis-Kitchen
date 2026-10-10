"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { type Dish } from "@/data/food-menu";
import { useFoodCart } from "@/lib/food/cart";
import { getFoodCartItemId } from "@/lib/food/cart-identity";
import { ComboContents } from "@/components/food/ComboContents";
import { ProductRatingBadge } from "@/features/reviews/components/ProductRatingBadge";

function getProteinTag(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes("chicken")) return "🐔 Chicken";
  if (n.includes("mutton") || n.includes("lamb")) return "🐐 Mutton";
  if (n.includes("prawn")) return "🦐 Prawns";
  if (n.includes("fish")) return "🐟 Fish";
  if (n.includes("egg")) return "🥚 Egg";
  if (n.includes("paneer")) return "🧀 Paneer";
  if (n.includes("mushroom")) return "🍄 Mushroom";
  return null;
}

export function DishCard({ dish }: { dish: Dish }) {
  const router = useRouter();
  const { items, addItem, removeOne } = useFoodCart();

  const qty = items
    .filter((i) => i.dish.id === dish.id)
    .reduce((sum, i) => sum + i.quantity, 0);

  const proteinTag = getProteinTag(dish.name);
  const hasVariants = dish.variants && dish.variants.length > 0;
  const kilogramPrice = dish.pricePerKg ?? 0;
  const priceAvailable = dish.kgOnly
    ? kilogramPrice > 0
    : dish.price > 0;
  const requiresDetails = Boolean(hasVariants || dish.kgOnly || !priceAvailable);
  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (requiresDetails) {
      router.push(`/food/${dish.id}`);
    } else {
      addItem({
        id: getFoodCartItemId(dish.id),
        dish,
        itemPrice: dish.price,
      });
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    const match = items.find((i) => i.dish.id === dish.id);
    if (match) removeOne(match.id);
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
        <p
          className={`mb-1 text-[11px] text-[#9A9A9A] ${
            dish.comboItems?.length
              ? "min-h-[48px] line-clamp-3"
              : "min-h-[32px] line-clamp-2"
          }`}
        >
          {dish.description}
        </p>
        <ProductRatingBadge zone="food" productId={dish.id} />
        {dish.comboItems?.length ? (
          <ComboContents items={dish.comboItems} serves={dish.comboServes} />
        ) : null}

        <div className="mt-auto pt-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span
                  className={`${priceAvailable ? "text-sm" : "text-[11px]"} font-bold text-[#1C1C1C]`}
                >
                  {priceAvailable
                    ? dish.kgOnly
                      ? `₹ ${kilogramPrice} / kg`
                      : `₹ ${dish.price}`
                    : "Price coming soon"}
                </span>
              </div>
            </div>
            {qty > 0 ? (
              <div className="flex h-8 w-[72px] items-center justify-between overflow-hidden rounded-md border-2 border-[#E23744] bg-[#E23744] shadow-sm">
                <button
                  type="button"
                  onClick={handleRemove}
                  className="flex h-full w-6 items-center justify-center text-[12px] font-bold text-white transition-colors hover:bg-[#C62835]"
                >
                  −
                </button>
                <span className="text-[11px] font-bold text-white flex-1 text-center">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex h-full w-6 items-center justify-center text-[12px] font-bold text-white transition-colors hover:bg-[#C62835]"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                className="flex h-8 w-[72px] items-center justify-center rounded-md border-2 border-[#E23744] bg-white text-[#E23744] shadow-sm transition-all hover:bg-[#E23744] hover:text-white active:scale-95"
              >
                <span className="text-[10px] font-bold">
                  {requiresDetails ? "DETAILS" : "ADD"}
                </span>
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
