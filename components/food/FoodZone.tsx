"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { SlotPicker, type SlotSelection } from "@/components/food/SlotPicker";
import { DeliveryPicker, type DeliverySelection } from "@/components/food/DeliveryPicker";
import { bookSlot } from "@/lib/food-slots";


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
import {
  Star,
  Clock,
  Flame,
  ChevronUp,
  X,
  Leaf,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  foodMenu,
  foodCategories,
  categoryEmoji,
  type DishCategory,
  type Dish,
} from "@/data/food-menu";
import {
  FOOD_ADD_ONS,
  getAddOnCartItem,
  useFoodCart,
} from "@/lib/food-cart";

// ─── Hero banner slides (offers + shop-by-category) ─────────────────────────
const heroSlides = [
  {
    badge: "🔥 Today's Special",
    title: "Free Dry Fruit Laddu on Orders Above ₹500",
    description:
      "Order your favourite Pulavs, Curries & Starters — hot and fresh, straight to your door.",
    cta: "Order Now",
    emoji: "🛵",
    gradient: "from-[#C41E2E] via-[#E23744] to-[#FF6B35]",
    category: null as DishCategory | null,
  },
  {
    badge: "🍗 Must Try",
    title: "Starters & Fry Items",
    description:
      "Ghee Roast Chicken Fry, Kaju Prawns Fry, Mutton Fry & more crispy delights. Starting ₹99.",
    cta: "Explore Starters",
    emoji: "🍗",
    gradient: "from-[#FF6B35] via-[#E07B00] to-[#C41E2E]",
    category: "Starters & Fry Items" as DishCategory,
  },
  {
    badge: "🍚 Fan Favourite",
    title: "Freshly Made Pulavs",
    description:
      "Special Chicken Pulav, Kaju Prawns Pulav, Mutton Pulav — served Mini, Regular & Family.",
    cta: "Explore Pulavs",
    emoji: "🍚",
    gradient: "from-[#8B1A1A] via-[#C41E2E] to-[#E07B00]",
    category: "Pulavs" as DishCategory,
  },
  {
    badge: "🍛 Chef's Selection",
    title: "Rich Curries & Gravies",
    description:
      "Green Chicken, Guntur Chicken, Gongura Chicken & Mutton Curry — single serving, big flavours.",
    cta: "Explore Curries",
    emoji: "🍛",
    gradient: "from-[#7A0000] via-[#A30000] to-[#E23744]",
    category: "Curries & Gravies" as DishCategory,
  },
  {
    badge: "🎁 Best Value",
    title: "Combo Meals",
    description:
      "Bagara Rice + Chicken Curry from ₹329. Bagara Rice + Mutton Curry from ₹429. Save more, eat more!",
    cta: "See Combos",
    emoji: "🎁",
    gradient: "from-[#5C0A0A] via-[#8B1A1A] to-[#C41E2E]",
    category: "Combos" as DishCategory,
  },
];

// ─── Shop-by-category pills ──────────────────────────────────────────────────
const shopByCategory = [
  {
    label: "Starters & Fry Items",
    emoji: "🍗",
    color: "#FF6B35",
    bg: "#FFF0EB",
    cat: "Starters & Fry Items" as DishCategory,
  },
  {
    label: "Pulavs",
    emoji: "🍚",
    color: "#E07B00",
    bg: "#FFF5E0",
    cat: "Pulavs" as DishCategory,
  },
  {
    label: "Curries & Gravies",
    emoji: "🍛",
    color: "#E23744",
    bg: "#FFF0F1",
    cat: "Curries & Gravies" as DishCategory,
  },
  {
    label: "Combos",
    emoji: "🎁",
    color: "#8B1A1A",
    bg: "#FFF0F0",
    cat: "Combos" as DishCategory,
  },
];

// ─── Veg / Non-veg indicator ─────────────────────────────────────────────────
function DietDot({ type }: { type: "veg" | "non-veg" }) {
  return (
    <span
      className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border-2 ${type === "veg" ? "border-green-600" : "border-red-600"
        }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${type === "veg" ? "bg-green-600" : "bg-red-600"
          }`}
      />
    </span>
  );
}

// ─── Individual dish card (Zomato-style) ─────────────────────────────────────
function DishCard({ dish }: { dish: Dish }) {
  const router = useRouter();
  const { items, addItem, removeOne } = useFoodCart();

  // Get total quantity of this dish (across all variants/customizations)
  const qty = items
    .filter((i) => i.dish.id === dish.id)
    .reduce((sum, i) => sum + i.quantity, 0);
  const proteinTag = getProteinTag(dish.name);
  const hasVariants = dish.variants && dish.variants.length > 0;

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasVariants) {
      // Navigate to product page so user can pick a variant
      router.push(`/food/${dish.id}`);
    } else {
      // Simple dish — add directly to cart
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
      className="flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-sm border border-[#F0F0F0] hover:shadow-md transition-shadow cursor-pointer"
    >
      {/* ── Top: 1:1 Emoji Image ── */}
      <div className="relative w-full aspect-square overflow-hidden rounded-xl">
        <div
          className={`absolute inset-0 bg-gradient-to-br ${dish.gradient} flex items-center justify-center text-6xl shadow-inner`}
        >
          {dish.emoji}
        </div>
      </div>

      {/* ── Bottom: Text info and button ── */}
      <div className="flex flex-col flex-1 gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <DietDot type={dish.dietType} />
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

        <h3 className="text-sm font-bold leading-tight text-[#282C3F] line-clamp-2">
          {dish.name}
        </h3>
        <p className="text-[11px] text-[#93959F] line-clamp-2 mb-1 min-h-[32px]">
          {dish.description}
        </p>

        <div className="mt-auto pt-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#282C3F]">
              ₹ {dish.price}
            </span>
            {qty > 0 ? (
              <div className="flex h-8 w-[72px] items-center justify-between overflow-hidden rounded-lg border-2 border-[#E23744] bg-[#E23744] shadow-sm">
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
                className="flex h-8 w-[72px] items-center justify-center rounded-lg border-2 border-[#E23744] bg-white text-[#E23744] shadow-sm transition-all hover:bg-[#E23744] hover:text-white active:scale-95"
              >
                <span className="text-[10px] font-bold">ADD</span>
              </button>
            )}
          </div>
          {qty > 0 && (
            <p className="text-[10px] text-[#E23744] font-semibold text-right">
              Tap to customise
            </p>
          )}
        </div>
      </div>
    </motion.article>
  );
}

// ─── Cart bottom sheet ────────────────────────────────────────────────────────
export function CartSheet({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const {
    items,
    totalCount,
    totalPrice,
    addItem,
    removeOne,
    removeItem,
    incrementQuantity,
  } = useFoodCart();

  const [selectedSlot, setSelectedSlot] = useState<SlotSelection | null>(null);
  const [deliverySelection, setDeliverySelection] = useState<DeliverySelection>({
    mode: "pickup",
    fee: 0,
    distanceKm: null,
    coordinates: null
  });

  const foodItems = items.filter((item) => !item.id.startsWith("addon--"));
  const addOnItems = items.filter((item) => item.id.startsWith("addon--"));
  const getAddOnQuantity = (addOnId: string) =>
    addOnItems.find((item) => item.id === `addon--${addOnId}`)?.quantity ?? 0;
  const foodSubtotal = foodItems.reduce(
    (sum, item) => sum + item.itemPrice * item.quantity,
    0,
  );
  const addOnsSubtotal = addOnItems.reduce(
    (sum, item) => sum + item.itemPrice * item.quantity,
    0,
  );
  const finalTotal = totalPrice + deliverySelection.fee;
  const deliveryLabel =
    deliverySelection.mode === "pickup"
      ? "Self pickup"
      : `Home delivery${deliverySelection.distanceKm ? ` · ${deliverySelection.distanceKm} km` : ""}`;
  const slotLabel = selectedSlot
    ? `${selectedSlot.meal === "lunch" ? "Lunch" : "Dinner"} · ${selectedSlot.dateLabel}`
    : "Choose slot";

  const whatsappNumber =
    typeof window !== "undefined"
      ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "91XXXXXXXXXX")
      : "91XXXXXXXXXX";

  // Build a pre-filled WhatsApp message with the full order summary
  const buildWhatsAppMessage = () => {
    const lines = items.map(
      ({ dish, variantLabel, addOns, customization, quantity, itemPrice }) => {
        let name = dish.name;
        if (variantLabel) name += ` (${variantLabel})`;
        let detail = "";
        if (addOns && addOns.length > 0)
          detail += `\n  + ${addOns.map((a) => a.name).join(", ")}`;
        if (customization) detail += `\n  Note: ${customization}`;
        return `• ${name} × ${quantity} = ₹${itemPrice * quantity}${detail}`;
      },
    );
    const slotLine = selectedSlot
      ? `*Delivery Slot:* ${selectedSlot.meal === "lunch" ? "🌞 Lunch" : "🌙 Dinner"} — ${selectedSlot.dateLabel}`
      : "*Delivery Slot:* Not selected — please confirm via chat";

    let deliveryText = "*Delivery Mode:* Self Pickup";
    if (deliverySelection.mode === "delivery") {
      deliveryText = `*Delivery Mode:* Home Delivery (${deliverySelection.distanceKm} km)\n*Delivery Fee:* ₹${deliverySelection.fee}`;
      if (deliverySelection.coordinates) {
        deliveryText += `\n*Map Location:* https://maps.google.com/?q=${deliverySelection.coordinates.lat},${deliverySelection.coordinates.lon}`;
      }
    }
    const finalTotal = totalPrice + deliverySelection.fee;

    const msg = [
      "Hi! I'd like to place a Ready to Eat order 🍛",
      "",
      slotLine,
      "",
      deliveryText,
      "",
      "*My Order:*",
      ...lines,
      "",
      `*Total to Pay: ₹${finalTotal}*`,
      "",
      "Please confirm availability and delivery time. Thank you!",
    ].join("\n");
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  };

  const handleOrderViaWhatsApp = () => {
    if (selectedSlot) {
      bookSlot(selectedSlot.dateStr, selectedSlot.meal);
    }
    window.open(buildWhatsAppMessage(), "_blank", "noreferrer");
  };

  return (
    <>

      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
      />

      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-sm flex-col bg-[#FFFDF8] shadow-2xl transition-transform duration-300 ease-in-out will-change-transform md:max-w-md ${isOpen ? "translate-x-0" : "translate-x-full"
          }`}
      >

        <div className="border-b border-[#E8DED1] bg-white px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#1A2614]">
                Today&apos;s Order
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#7A5B46]">
                {foodItems.length} dish type{foodItems.length !== 1 ? "s" : ""} · {totalCount} item{totalCount !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#7A9580] transition hover:bg-[#F9F5ED] hover:text-[#1A2614]"
              aria-label="Close cart"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-[#E8DED1] bg-[#FFF8F0] px-3 py-2">
              <p className="font-semibold uppercase tracking-[0.14em] text-[#A65F18]">
                Slot
              </p>
              <p className="mt-1 truncate font-bold text-[#282C3F]">{slotLabel}</p>
            </div>
            <div className="rounded-xl border border-[#E8DED1] bg-[#FFF8F0] px-3 py-2">
              <p className="font-semibold uppercase tracking-[0.14em] text-[#A65F18]">
                Mode
              </p>
              <p className="mt-1 truncate font-bold text-[#282C3F]">{deliveryLabel}</p>
            </div>
          </div>
        </div>

        <div className="hidden">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl">🛒</span>
              <h2 className="text-base font-bold">Today&apos;s Order</h2>
            </div>
            <p className="mt-0.5 text-xs text-white/80">
              {totalCount} item{totalCount !== 1 ? "s" : ""} · ₹{totalPrice}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
          >
            <X className="h-4 w-4" />
          </button>
        </div>


        <div className="flex items-center gap-2 border-b border-[#F2E7DA] bg-[#FFF7ED] px-5 py-2.5 text-xs text-[#7A3500]">
          <span className="text-base">⚡</span>
          <span>
            <strong>Same-day delivery</strong> — Order by{" "}
            <strong>11 AM for lunch</strong> ·{" "}
            <strong>6 PM for dinner</strong>
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="text-6xl">🍽️</div>
              <div>
                <p className="text-base font-bold text-[#282C3F]">
                  Your plate is empty 😢
                </p>
                <p className="mt-1 text-sm text-[#93959F]">
                  Add dishes from the menu to get started
                </p>
              </div>
              <button
                onClick={onClose}
                className="mt-2 rounded-full bg-[#E23744] px-6 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div>
              <div className="space-y-3 px-5 py-4">
                {foodItems.map(
                  ({
                    id,
                    dish,
                    variantLabel,
                    addOns,
                    customization,
                    quantity,
                    itemPrice,
                  }) => (
                    <div
                      key={id}
                      className="flex gap-3 rounded-2xl border border-[#E8DED1] bg-[#F9F5ED] p-4"
                    >
                      <div
                        className={`h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br ${dish.gradient} flex items-center justify-center text-2xl`}
                      >
                        {dish.emoji}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#7A9580]">
                          {dish.category}
                        </p>
                        <p className="text-sm font-semibold text-[#282C3F]">
                          {dish.name}
                          {variantLabel && (
                            <span className="ml-1 text-xs text-[#E23744]">
                              ({variantLabel})
                            </span>
                          )}
                        </p>

                        {addOns && addOns.length > 0 && (
                          <p className="mt-0.5 text-[10px] leading-tight text-[#686B78]">
                            <span className="font-semibold text-[#282C3F]">
                              Add-ons:
                            </span>{" "}
                            {addOns.map((a) => a.name).join(", ")}
                          </p>
                        )}
                        {customization && (
                          <p className="mt-0.5 text-[10px] leading-tight text-[#686B78] italic">
                            &quot;{customization}&quot;
                          </p>
                        )}
                        <p className="mt-1 text-xs text-[#93959F]">
                          ₹{itemPrice} each
                        </p>
                      </div>

                      <div className="flex flex-col items-end justify-between">
                        <button
                          type="button"
                          onClick={() => removeItem(id)}
                          className="mb-1 text-xs font-semibold text-[#7A9580] transition hover:text-[#1A2614]"
                        >
                          Remove
                        </button>
                        <p className="text-sm font-bold text-[#282C3F]">
                          ₹{itemPrice * quantity}
                        </p>
                        <div className="mt-2 inline-flex items-center rounded-full border border-[#D4E8DA] bg-white">
                          <button
                            onClick={() => removeOne(id)}
                            className="px-3 py-1 text-sm font-bold text-[#E23744]"
                          >
                            −
                          </button>
                          <span className="min-w-8 text-center text-sm font-semibold text-[#1A2614]">
                            {quantity}
                          </span>
                          <button
                            onClick={() => incrementQuantity(id)}
                            className="px-3 py-1 text-sm font-bold text-[#E23744]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>

              <div className="px-5 pb-4">
                <div className="rounded-2xl border border-[#E8DED1] bg-white p-4">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#686B78]">
                    Add-ons
                  </h3>
                  <p className="mt-1 text-[11px] text-[#93959F]">
                    Raita and sides for this order.
                  </p>
                  </div>
                  <p className="text-sm font-bold text-[#1A2614]">
                    Rs. {addOnsSubtotal}
                  </p>
                </div>
                <div className="space-y-2">
                  {FOOD_ADD_ONS.map((addOn) => {
                    const quantity = getAddOnQuantity(addOn.id);
                    const cartId = `addon--${addOn.id}`;

                    return (
                      <div
                        key={addOn.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#F0F0F0] bg-[#FFFDF8] px-3 py-3"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#282C3F]">
                            {addOn.name}
                          </p>
                          <p className="mt-0.5 text-xs text-[#93959F]">
                            Rs. {addOn.price} each
                          </p>
                        </div>

                        {quantity > 0 ? (
                          <div className="flex shrink-0 items-center gap-2">
                            <p className="hidden text-sm font-bold text-[#282C3F] sm:block">
                              Rs. {addOn.price * quantity}
                            </p>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => removeOne(cartId)}
                                className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E23744] text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                              >
                                -
                              </button>
                              <span className="w-5 text-center text-xs font-bold text-[#282C3F]">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => incrementQuantity(cartId)}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E23744] text-xs font-bold text-white transition hover:bg-[#c41e2e]"
                              >
                                +
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(cartId)}
                              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF0F1] text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                              aria-label={`Remove ${addOn.name} from cart`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addItem(getAddOnCartItem(addOn))}
                            className="shrink-0 rounded-full border border-[#E23744] px-4 py-1.5 text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Bill + CTA (inside the scroll area) ── */}
              </div>

              <div className="border-t border-[#F0F0F0] bg-white px-5 pb-8 pt-4">
                {/* Bill summary */}
                <div className="mb-4 rounded-2xl bg-[#F8F8F8] p-4">
                  <h3 className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#686B78]">
                    Bill Summary
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-[#282C3F]">
                      <span>Item Total</span>
                      <span className="font-semibold">₹{totalPrice}</span>
                    </div>
                    <div className="flex justify-between text-[#93959F]">
                      <span>
                        Delivery{" "}
                        {deliverySelection.mode === "delivery" && deliverySelection.distanceKm && (
                          <span className="text-xs">({deliverySelection.distanceKm} km)</span>
                        )}
                      </span>
                      {deliverySelection.mode === "pickup" ? (
                        <span className="font-semibold text-green-600">FREE</span>
                      ) : (
                        <span className="font-semibold">₹{deliverySelection.fee}</span>
                      )}
                    </div>
                    <div className="mt-2 flex justify-between border-t border-dashed border-[#E0E0E0] pt-2 font-bold text-[#282C3F]">
                      <span>To Pay</span>
                      <span>₹{totalPrice + deliverySelection.fee}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4 mb-4">
                  {/* ── Slot Picker ── */}
                  <SlotPicker
                    whatsappNumber={whatsappNumber}
                    onSelectionChange={setSelectedSlot}
                  />

                  {/* ── Delivery Picker ── */}
                  <DeliveryPicker onSelectionChange={setDeliverySelection} isOpen={isOpen} />
                </div>

                <div className="mb-4 rounded-xl border border-[#FFE0B2] bg-[#FFF8F0] px-4 py-3 text-xs text-[#7A3500]">
                  <p className="font-semibold">📋 How to place your order</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#A05000]">
                    Select a delivery slot above, then tap &quot;Order via WhatsApp&quot;.
                    Your full order summary with slot will be pre-filled. Our team
                    confirms within minutes.
                  </p>
                </div>

                {/* Primary CTA — WhatsApp */}
                <button
                  type="button"
                  onClick={handleOrderViaWhatsApp}
                  disabled={!selectedSlot}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] ${selectedSlot
                    ? "bg-[#25D366] shadow-[#25D366]/30 hover:bg-[#1eb558]"
                    : "cursor-not-allowed bg-[#B0B0B0] shadow-none"
                    }`}
                >
                  <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.554 4.104 1.523 5.83L.057 23.886a.5.5 0 0 0 .606.61l6.198-1.42A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 0 1-5.026-1.38l-.36-.214-3.732.855.883-3.62-.235-.373A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
                  </svg>
                  {selectedSlot
                    ? `Order via WhatsApp · ₹${totalPrice + deliverySelection.fee}`
                    : "Select a slot to continue"}
                </button>

                <button
                  onClick={onClose}
                  className="mt-3 w-full rounded-2xl border border-[#E8E8E8] py-3 text-sm font-semibold text-[#686B78] transition hover:border-[#E23744] hover:text-[#E23744]"
                >
                  + Add More Items
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

// ─── Floating cart bar ────────────────────────────────────────────────────────
function FloatingCartBar() {
  const { items, totalCount, totalPrice, incrementQuantity, removeOne } = useFoodCart();
  const [isExpanded, setIsExpanded] = useState(false);

  const whatsappNumber =
    typeof window !== "undefined"
      ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "91XXXXXXXXXX")
      : "91XXXXXXXXXX";

  const buildWhatsAppMessage = () => {
    const lines = items.map(({ dish, variantLabel, quantity, itemPrice }) => {
      const name = variantLabel ? `${dish.name} (${variantLabel})` : dish.name;
      return `• ${name} × ${quantity} = ₹${itemPrice * quantity}`;
    });
    const msg = [
      "Hi! I'd like to place a Ready to Eat order 🍛",
      "",
      "*My Order:*",
      ...lines,
      "",
      `*Total: ₹${totalPrice}*`,
      "",
      "Please confirm availability and delivery time. Thank you!",
    ].join("\n");
    return `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`;
  };

  // Collapse when cart becomes empty
  useEffect(() => {
    if (totalCount === 0) setIsExpanded(false);
  }, [totalCount]);

  return (
    <AnimatePresence>
      {totalCount > 0 && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="fixed bottom-6 left-1/2 z-30 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2"
        >
          {/* ── Expanded item list ── */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                key="cart-expanded"
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="mb-2 overflow-hidden rounded-2xl bg-white shadow-[0_8px_40px_rgba(0,0,0,0.18)]"
              >
                {/* Header */}
                <div className="border-b border-[#F0F0F0] px-4 py-3">
                  <p className="text-xs font-extrabold uppercase tracking-widest text-[#282C3F]">
                    Your Order
                  </p>
                </div>

                {/* Item rows */}
                <div className="max-h-60 overflow-y-auto">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-3 border-b border-[#F8F8F8] px-4 py-3 last:border-0"
                    >
                      {/* Veg/non-veg dot */}
                      <span
                        className={`mt-0.5 h-3 w-3 shrink-0 rounded-sm border-2 ${
                          item.dish.dietType === "veg"
                            ? "border-[#3d9b6c] bg-[#3d9b6c]"
                            : "border-[#E23744] bg-[#E23744]"
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#282C3F]">
                          {item.dish.name}
                          {item.variantLabel && (
                            <span className="ml-1 font-normal text-[#93959F]">
                              ({item.variantLabel})
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#686B78]">
                          ₹{item.itemPrice} each
                        </p>
                      </div>
                      {/* Qty controls */}
                      <div className="flex items-center gap-1.5 rounded-lg border border-[#E23744] bg-white">
                        <button
                          type="button"
                          onClick={() => removeOne(item.id)}
                          className="flex h-7 w-7 items-center justify-center text-[#E23744] text-lg font-bold transition hover:bg-[#FFF0F1]"
                        >
                          −
                        </button>
                        <span className="min-w-[1rem] text-center text-xs font-bold text-[#282C3F]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementQuantity(item.id)}
                          className="flex h-7 w-7 items-center justify-center text-[#E23744] text-lg font-bold transition hover:bg-[#FFF0F1]"
                        >
                          +
                        </button>
                      </div>
                      {/* Line total */}
                      <p className="w-14 text-right text-xs font-bold text-[#282C3F]">
                        ₹{item.itemPrice * item.quantity}
                      </p>
                    </div>
                  ))}
                </div>

                {/* WhatsApp CTA */}
                <div className="border-t border-[#F0F0F0] px-4 py-3">
                  <a
                    href={buildWhatsAppMessage()}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#1eb558] active:scale-[0.98]"
                  >
                    <span>🛒</span>
                    Order via WhatsApp · ₹{totalPrice}
                  </a>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Collapsed bar ── */}
          <button
            onClick={() => setIsExpanded((p) => !p)}
            className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#E23744] to-[#FF6B35] px-5 py-4 shadow-[0_8px_30px_rgba(226,55,68,0.45)] transition hover:brightness-105 active:scale-[0.98]"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white">
                {totalCount}
              </span>
              <span className="text-sm font-bold text-white">
                {totalCount} item{totalCount !== 1 ? "s" : ""} in cart
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">₹{totalPrice}</span>
              <motion.span
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.2 }}
                className="inline-flex"
              >
                <ChevronUp className="h-4 w-4 text-white" />
              </motion.span>
            </div>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ─── Hero Banner (e-commerce style with auto-slide + category pills) ───
function FoodHeroBanner({
  onCategoryClick,
}: {
  onCategoryClick: (cat: DishCategory) => void;
}) {
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  const showPrev = () =>
    setIndex((p) => (p - 1 + heroSlides.length) % heroSlides.length);
  const showNext = () => setIndex((p) => (p + 1) % heroSlides.length);

  useEffect(() => {
    const id = setInterval(showNext, 4000);
    return () => clearInterval(id);
  }, [index]);

  const slide = heroSlides[index];

  return (
    <div className="bg-white">
      <section
        className="relative overflow-hidden bg-[#1A0000] text-white"
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const dx =
            touchStartX - (e.changedTouches[0]?.clientX ?? touchStartX);
          if (Math.abs(dx) > 40) {
            if (dx > 0) showNext();
            else showPrev();
          }
          setTouchStartX(null);
        }}
      >
        <div className="relative w-full min-h-[260px] sm:min-h-[320px] md:min-h-[360px] lg:min-h-[440px] xl:min-h-[500px]">
          <div
            className={`absolute inset-0 bg-gradient-to-br ${slide.gradient}`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_50%,rgba(255,100,100,0.15),transparent_60%)]" />
            <div className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-5xl opacity-20 sm:right-12 sm:text-6xl md:right-16 md:text-7xl lg:right-24 lg:text-8xl xl:right-28 xl:text-9xl select-none">
              {slide.emoji}
            </div>
          </div>

          <div className="absolute left-16 top-1/2 z-10 -translate-y-1/2 max-w-[18rem] space-y-3 sm:left-20 sm:max-w-sm sm:space-y-4 md:left-24 md:max-w-md lg:left-28 lg:max-w-lg lg:space-y-5 xl:left-32 xl:max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#FFBBBB] sm:text-sm">
              {slide.badge}
            </p>
            <h2 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl md:text-[2.8rem] lg:text-5xl xl:text-6xl">
              {slide.title}
            </h2>
            <p className="text-xs leading-relaxed text-white/75 sm:text-sm">
              {slide.description}
            </p>
            {slide.category ? (
              <button
                onClick={() => onCategoryClick(slide.category!)}
                className="mt-2 inline-flex h-11 items-center rounded-full bg-[#E23744] px-5 text-xs font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95 sm:px-6 sm:text-sm"
              >
                {slide.cta} →
              </button>
            ) : (
              <button
                onClick={() => onCategoryClick("Starters & Fry Items")}
                className="mt-2 inline-flex h-11 items-center rounded-full bg-[#E23744] px-5 text-xs font-bold text-white shadow transition hover:bg-[#c41e2e] active:scale-95 sm:px-6 sm:text-sm"
              >
                {slide.cta} →
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={showPrev}
            className="absolute left-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 lg:inline-flex xl:left-5"
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={showNext}
            className="absolute right-4 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20 lg:inline-flex xl:right-5"
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2 sm:bottom-4">
          {heroSlides.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              className={`pointer-events-auto h-1.5 rounded-full bg-white/50 transition-all ${i === index ? "w-6 bg-white" : "w-2"}`}
            />
          ))}
        </div>
      </section>

      {/* ── Info pills ── */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#F0F0F0] px-4 py-3">
        <span className="flex items-center gap-1 text-xs font-semibold text-[#282C3F]">
          <Star className="h-3 w-3 fill-[#FFD700] text-[#FFD700]" />
          4.8 (200+ orders)
        </span>
        <span className="text-[#E8E8E8]">·</span>
        <span className="flex items-center gap-1 text-xs text-[#686B78]">
          <Clock className="h-3 w-3" />
          30 – 45 min
        </span>
        <span className="text-[#E8E8E8]">·</span>
        <span className="flex items-center gap-1 text-xs text-[#686B78]">
          <Flame className="h-3 w-3 text-[#E23744]" />
          Made fresh daily
        </span>
        <span className="ml-auto rounded-full bg-[#FFF0F1] px-2.5 py-0.5 text-[10px] font-bold text-[#E23744]">
          🔴 OPEN
        </span>
      </div>

      {/* ── Shop by Category ── */}
      <div className="mx-auto max-w-3xl px-4 py-8 text-center">
        <p className="mb-6 text-sm font-extrabold uppercase tracking-widest text-[#282C3F] opacity-80">
          What&apos;s on your mind?
        </p>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-6 px-2 py-2">
          {shopByCategory.map((c) => (
            <button
              key={c.cat}
              onClick={() => onCategoryClick(c.cat)}
              className="group flex w-[76px] shrink-0 flex-col items-center gap-2.5"
            >
              <div
                className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-full shadow-sm transition-transform duration-300 group-hover:-translate-y-1 group-active:scale-95"
                style={{ background: c.bg }}
              >
                <span className="text-4xl drop-shadow-sm">{c.emoji}</span>
              </div>
              <span className="text-center text-[11px] font-bold leading-snug text-[#3D4152] group-hover:text-[#282C3F]">
                {c.label}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main FoodZone page ───────────────────────────────────────────────────────
export function FoodZone() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);

  const categoryRefs = useRef<Record<DishCategory, HTMLElement | null>>({
    "Starters & Fry Items": null,
    Pulavs: null,
    "Curries & Gravies": null,
    Combos: null,
  });

  const filteredMenu = foodMenu.filter((dish) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      dish.name.toLowerCase().includes(q) ||
      dish.description.toLowerCase().includes(q) ||
      dish.category.toLowerCase().includes(q)
    );
  });

  const scrollToCategory = useCallback((cat: DishCategory) => {
    setSearchQuery("");
    const el = categoryRefs.current[cat];
    if (el) {
      const offset = 88;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
    }
  }, []);

  // Custom events from the shared header navigation
  useEffect(() => {
    const handleNavScroll = (e: Event) => {
      const catId = (e as CustomEvent).detail;
      const mapping: Record<string, DishCategory> = {
        "starters-fry-items": "Starters & Fry Items",
        pulavs: "Pulavs",
        "curries-gravies": "Curries & Gravies",
        combos: "Combos",
      };
      if (mapping[catId]) scrollToCategory(mapping[catId]);
    };
    window.addEventListener("foodzone-scroll", handleNavScroll);

    const handleNavSearch = (e: Event) => {
      const query = (e as CustomEvent).detail;
      setSearchQuery(query);
    };
    window.addEventListener("foodzone-search", handleNavSearch);

    const handleOpenCart = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handleOpenCart);

    return () => {
      window.removeEventListener("foodzone-scroll", handleNavScroll);
      window.removeEventListener("foodzone-search", handleNavSearch);
      window.removeEventListener("foodzone-open-cart", handleOpenCart);
    };
  }, [scrollToCategory]);

  const groupedMenu = foodCategories.map((cat) => ({
    category: cat,
    dishes: filteredMenu.filter((d) => d.category === cat),
  }));

  return (
    <div className="min-h-screen bg-[#F8F8F8] pb-32 font-sans">
      {/* ── Hero Banner ── */}
      <FoodHeroBanner onCategoryClick={scrollToCategory} />

      {/* ── Menu content ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
        {searchQuery ? (
          <div>
            <p className="mb-3 text-sm text-[#686B78]">
              {filteredMenu.length} result{filteredMenu.length !== 1 ? "s" : ""}{" "}
              for &quot;{searchQuery}&quot;
            </p>
            {filteredMenu.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {filteredMenu.map((dish) => (
                  <DishCard key={dish.id} dish={dish} />
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl bg-white py-12 text-center shadow-sm">
                <p className="text-4xl">🍽️</p>
                <p className="mt-3 text-sm font-semibold text-[#282C3F]">
                  No dishes found
                </p>
                <p className="mt-1 text-xs text-[#93959F]">
                  Try a different search term
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {groupedMenu.map(({ category, dishes }) =>
              dishes.length === 0 ? null : (
                <section
                  key={category}
                  ref={(el) => {
                    categoryRefs.current[category] = el;
                  }}
                >
                  {/* Category heading */}
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-2xl">{categoryEmoji[category]}</span>
                    <div>
                      <h2 className="text-lg font-bold text-[#282C3F]">
                        {category}
                      </h2>
                      <p className="text-xs text-[#93959F]">
                        {dishes.length} item{dishes.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>

                  {/* Dishes */}
                  <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {dishes.map((dish) => (
                      <DishCard key={dish.id} dish={dish} />
                    ))}
                  </div>
                </section>
              ),
            )}

            {/* Footer note */}
            <div className="rounded-2xl bg-white p-5 text-center shadow-sm">
              <div className="flex items-center justify-center gap-2 text-sm text-[#686B78]">
                <Leaf className="h-4 w-4 text-green-500" />
                <span>
                  All curries served with rice or roti. Call us to customize
                  your order!
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Floating cart bar ── */}
      <FloatingCartBar />

      {/* ── Cart sheet ── */}
      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
}
