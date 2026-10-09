"use client";

import { useEffect, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  Minus,
  Package,
  Plus,
  Scale,
  ShoppingBag,
} from "lucide-react";
import { foodMenu } from "@/data/food-menu";
import { useFoodCart } from "@/lib/food/cart";
import { getFoodCartItemId } from "@/lib/food/cart-identity";
import { ProductFaqs } from "@/components/store/ProductFaqs";
import { CartSheet } from "@/components/food/CartSheet";
import { ProductReviews } from "@/components/shared/ProductReviews";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { GooeyFilter, Toggle } from "@/components/ui/liquid-toggle";
import { ComboContents } from "@/components/food/ComboContents";

const FRESH_FOOD_FAQS = [
  {
    question: "Is the food made fresh?",
    answer:
      "Yes. Ready-to-eat dishes are prepared after your order is confirmed and packed for the selected lunch or dinner slot.",
  },
  {
    question: "Can I choose the spice level?",
    answer:
      "Add your preference in Special Instructions. We will accommodate it wherever the recipe allows.",
  },
  {
    question: "Can I place a bulk or party order?",
    answer:
      "Yes. Please contact us at least two days in advance so we can confirm quantities, timing, and delivery.",
  },
  {
    question: "How does delivery work?",
    answer:
      "Choose self pickup or local delivery in your cart. Delivery availability and charges are confirmed from your location.",
  },
];

export function FreshFoodProductClient({ id }: { id: string }) {
  const router = useRouter();
  const dish = foodMenu.find((item) => item.id === id);
  const { addItem, removeOne, items } = useFoodCart();
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [customization, setCustomization] = useState("");
  const [bonePreference, setBonePreference] = useState<"bone" | "boneless">(
    "bone",
  );
  const [orderByKg, setOrderByKg] = useState(Boolean(dish?.kgOnly));

  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  if (!dish) return notFound();

  const hasVariants = Boolean(dish.variants?.length);
  const currentVariant = hasVariants
    ? dish.variants![selectedVariantIdx]
    : null;
  const basePrice = currentVariant?.price ?? dish.price;
  const bonelessPricing = dish.bonelessPricing;
  const hasBonelessToggle = Boolean(bonelessPricing);
  const bonelessPrice = bonelessPricing
    ? currentVariant && bonelessPricing.variantBonelessPrices
      ? (bonelessPricing.variantBonelessPrices[currentVariant.label] ??
        bonelessPricing.bonelessPrice)
      : bonelessPricing.bonelessPrice
    : 0;
  const bonelessPriceTBD = bonelessPrice === 0;
  const kgBonePrice = dish.pricePerKg ?? 0;
  const kgBonelessPrice = bonelessPricing?.bonelessPricePerKg ?? 0;
  const hasKgPricing =
    Boolean(dish.kgOnly) || kgBonePrice > 0 || kgBonelessPrice > 0;
  const selectedBonelessPrice = orderByKg ? kgBonelessPrice : bonelessPrice;
  const needsBonelessQuote =
    hasBonelessToggle &&
    bonePreference === "boneless" &&
    selectedBonelessPrice === 0;
  const unitPrice = orderByKg
    ? bonePreference === "boneless"
      ? kgBonelessPrice
      : kgBonePrice
    : hasBonelessToggle && bonePreference === "boneless" && !needsBonelessQuote
      ? bonelessPrice
      : basePrice;
  const resolvedServingQty =
    currentVariant?.servingQty ?? dish.servingQty ?? null;
  const resolvedRawMeatQty =
    currentVariant?.rawMeatQty ?? dish.rawMeatQty ?? null;
  const rawMeatDisplay = (() => {
    if (
      !resolvedRawMeatQty ||
      resolvedRawMeatQty.trim() === "" ||
      resolvedRawMeatQty.trim() === "0 gms"
    ) {
      return null;
    }
    const lower = dish.name.toLowerCase();
    let meat = "";
    if (lower.includes("chicken")) meat = "chicken";
    else if (lower.includes("mutton")) meat = "mutton";
    else if (lower.includes("prawn")) meat = "prawns";
    else if (lower.includes("fish")) meat = "fish";
    else if (lower.includes("egg")) meat = "eggs";
    else if (dish.dietType === "non-veg") meat = "meat";

    let label = meat ? `Raw ${meat} used` : "Raw meat used";
    if (meat === "prawns") {
      label = "Raw de-shelled prawns used";
    }

    let value = resolvedRawMeatQty.trim();
    if (meat === "prawns") {
      const weightMatch = value.match(/^\d+(?:-\d+)?\s*(?:gms|g|kg)/i);
      if (weightMatch) {
        value = weightMatch[0];
      }
    } else if (meat) {
      const regex = new RegExp(
        `(?:\\s*of)?\\s*(?:boneless-?)?\\b${meat}s?\\b`,
        "gi",
      );
      const cleaned = value.replace(regex, "").trim().replace(/\s+/g, " ");
      if (cleaned.length >= 2) {
        value = cleaned;
      }
    }
    return { label, value };
  })();
  const boneNote = hasBonelessToggle
    ? bonePreference === "boneless"
      ? "[Boneless]"
      : ""
    : "";
  const orderModeNote = orderByKg ? "[1 kg order]" : "";
  const selectedVariantLabel = orderByKg
    ? hasBonelessToggle
      ? `1 kg · ${bonePreference === "boneless" ? "Boneless" : "With bone"}`
      : "1 kg"
    : currentVariant?.label;
  const customId = getFoodCartItemId(dish.id, {
    variantLabel: orderByKg ? null : currentVariant?.label,
    bonePreference: hasBonelessToggle ? bonePreference : undefined,
    orderByKg,
    customization,
  });
  const selectedCartItem = items.find((item) => item.id === customId);
  const cartQty = selectedCartItem?.quantity ?? 0;

  const handleAddToCart = () => {
    if (needsBonelessQuote || unitPrice <= 0) return;
    const fullCustomization = [orderModeNote, boneNote, customization]
      .filter(Boolean)
      .join(" ");

    addItem({
      id: customId,
      dish,
      variantLabel: selectedVariantLabel,
      customization: fullCustomization,
      itemPrice: unitPrice,
    });
  };

  const handleRemoveOne = () => {
    if (selectedCartItem) removeOne(selectedCartItem.id);
  };

  const handleKgToggle = (nextValue: boolean) => {
    if (nextValue && kgBonePrice === 0 && kgBonelessPrice > 0) {
      setBonePreference("boneless");
    } else if (
      nextValue &&
      bonePreference === "boneless" &&
      kgBonelessPrice === 0 &&
      kgBonePrice > 0
    ) {
      setBonePreference("bone");
    }
    setOrderByKg(nextValue);
  };

  return (
    <main className="min-h-screen bg-[#F8F8F8] text-[#1C1C1C]">
      <div className="site-container py-6 sm:py-8">
        <button
          type="button"
          onClick={() => router.back()}
          className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[#E23744] transition hover:text-[#1C1C1C]"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </button>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <div className="space-y-4 lg:sticky lg:top-28">
            <div
              className={`relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg border border-black/5 bg-gradient-to-br ${dish.gradient} text-[104px] shadow-[0_14px_36px_rgba(25,45,34,0.12)] sm:aspect-square sm:text-[160px]`}
            >
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/40 bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#43A047] backdrop-blur">
                  {dish.dietType === "veg" ? "Pure veg" : "Non-veg"}
                </span>
                {dish.isChefSpecial ? (
                  <span className="rounded-full border border-white/40 bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#E23744] backdrop-blur">
                    Chef special
                  </span>
                ) : null}
              </div>
              <span aria-hidden="true">{dish.emoji}</span>
            </div>
          </div>

          <section className="rounded-lg border border-[#E9E9EB] bg-white p-5 shadow-[0_14px_36px_rgba(25,45,34,0.07)] sm:p-7 lg:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E23744]">
              {dish.category}
            </p>
            <h1 className="mt-2 text-2xl font-bold leading-tight text-[#1C1C1C] sm:text-2xl">
              {dish.name}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#696969] sm:text-base">
              {dish.description}
            </p>

            {dish.comboItems?.length ? (
              <ComboContents
                items={dish.comboItems}
                serves={dish.comboServes}
                variant="detail"
              />
            ) : null}

            {hasKgPricing ? (
              <div className="mt-3 border-y border-[#E9E9EB] py-4">
                {dish.kgOnly ? (
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-sm font-bold text-[#1C1C1C]">
                        Sold by kilogram
                      </h2>
                      <p className="mt-1 text-xs text-[#696969]">
                        This item is available only in 1 kg increments.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#F0B4B9] bg-[#FFF1F2] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#E23744]">
                      1 kg minimum
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-sm font-bold text-[#1C1C1C]">
                        Would you like to order by KG ?
                      </h2>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`min-w-5 text-right text-xs font-bold transition-colors ${
                          orderByKg ? "text-[#E23744]" : "text-[#696969]"
                        }`}
                      >
                        {orderByKg ? "Yes" : "No"}
                      </span>
                      <GooeyFilter />
                      <Toggle
                        checked={orderByKg}
                        onCheckedChange={handleKgToggle}
                        variant="danger"
                        ariaLabel="Order this dish by kilogram"
                      />
                    </div>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {orderByKg ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0, y: -8 }}
                      animate={{ opacity: 1, height: "auto", y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -8 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`mt-5 grid gap-2 ${hasBonelessToggle ? "grid-cols-2" : "grid-cols-1"}`}
                      >
                        <button
                          type="button"
                          disabled={kgBonePrice === 0}
                          onClick={() => setBonePreference("bone")}
                          className={`rounded-lg border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                            bonePreference === "bone"
                              ? "border-[#E23744] bg-[#FFF1F2] shadow-[inset_0_0_0_1px_#E23744]"
                              : "border-[#E9E9EB] bg-white hover:border-[#F0B4B9]"
                          }`}
                        >
                          <span className="flex items-center gap-2 text-xs font-bold text-[#1C1C1C]">
                            <Scale className="h-4 w-4 text-[#E23744]" />
                            {hasBonelessToggle ? "With bone" : "1 kg portion"}
                          </span>
                          <span className="mt-2 block text-lg font-black text-[#1C1C1C]">
                            {kgBonePrice > 0
                              ? `Rs.${kgBonePrice}`
                              : dish.kgOnly
                                ? "Price coming soon"
                                : "Unavailable"}
                          </span>
                          {kgBonePrice > 0 ? (
                            <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#696969]">
                              per kilogram
                            </span>
                          ) : null}
                        </button>

                        {hasBonelessToggle ? (
                          <button
                            type="button"
                            disabled={kgBonelessPrice === 0}
                            onClick={() => setBonePreference("boneless")}
                            className={`rounded-lg border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                              bonePreference === "boneless"
                                ? "border-[#E23744] bg-[#FFF1F2] shadow-[inset_0_0_0_1px_#E23744]"
                                : "border-[#E9E9EB] bg-white hover:border-[#F0B4B9]"
                            }`}
                          >
                            <span className="flex items-center gap-2 text-xs font-bold text-[#1C1C1C]">
                              <Scale className="h-4 w-4 text-[#E23744]" />
                              Boneless
                            </span>
                            <span className="mt-2 block text-lg font-black text-[#1C1C1C]">
                              {kgBonelessPrice > 0
                                ? `Rs.${kgBonelessPrice}`
                                : "Unavailable"}
                            </span>
                            {kgBonelessPrice > 0 ? (
                              <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#696969]">
                                per kilogram
                              </span>
                            ) : null}
                          </button>
                        ) : null}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : null}

            {!orderByKg && (resolvedServingQty || rawMeatDisplay) && (
              <div className="mt-5 flex flex-wrap gap-2.5">
                {resolvedServingQty ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9E9EB] bg-[#FFF1F2] px-3.5 py-1.5 text-xs font-medium text-[#696969]">
                    <Package className="h-3.5 w-3.5 text-[#E23744]" />
                    <span>
                      Parcel Quantity :{" "}
                      <span className="font-bold text-[#1C1C1C]">
                        {resolvedServingQty}
                      </span>
                    </span>
                  </span>
                ) : null}
                {rawMeatDisplay ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9DFD5] bg-[#FCF7F1] px-3.5 py-1.5 text-xs font-medium text-[#696969]">
                    <Scale className="h-3.5 w-3.5 text-[#855038]" />
                    <span>
                      {rawMeatDisplay.label} :{" "}
                      <span className="font-bold text-[#1C1C1C]">
                        {rawMeatDisplay.value}
                      </span>
                    </span>
                  </span>
                ) : null}
              </div>
            )}

            {hasVariants && !orderByKg ? (
              <div className="mt-8 border-t border-[#E9E9EB] pt-7">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#696969]">
                  Choose a size
                </h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {dish.variants!.map((variant, index) => {
                    const selected = selectedVariantIdx === index;
                    return (
                      <button
                        key={variant.label}
                        type="button"
                        onClick={() => setSelectedVariantIdx(index)}
                        className={`rounded-lg border p-3 text-left transition ${
                          selected
                            ? "border-[#E23744] bg-[#FFF1F2] shadow-[inset_0_0_0_1px_#E23744]"
                            : "border-[#E9E9EB] bg-white hover:border-[#F0B4B9]"
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#696969]">
                          {variant.label} - {variant.serves}
                        </p>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-lg font-black text-[#1C1C1C]">
                            Rs.{variant.price}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {hasBonelessToggle && !orderByKg ? (
              <div className="mt-7">
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#696969]">
                  Meat Type
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(["bone", "boneless"] as const).map((option) => {
                    const selected = bonePreference === option;
                    const isBoneless = option === "boneless";
                    const label = isBoneless
                      ? (bonelessPricing!.bonelessLabel ?? "Boneless")
                      : (bonelessPricing!.boneLabel ?? "With bone");
                    const price = isBoneless ? bonelessPrice : basePrice;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setBonePreference(option)}
                        className={`rounded-lg border px-4 py-3 text-left transition ${
                          selected
                            ? "border-[#E23744] bg-[#FFF1F2] shadow-[inset_0_0_0_1px_#E23744]"
                            : "border-[#E9E9EB] hover:border-[#F0B4B9]"
                        }`}
                      >
                        <p className="text-xs font-bold text-[#1C1C1C]">
                          {label}
                        </p>
                        <p className="mt-1 text-sm font-black text-[#1C1C1C]">
                          {isBoneless && bonelessPriceTBD
                            ? "Price on request"
                            : `Rs.${price}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
                {needsBonelessQuote ? (
                  <p className="mt-2 text-xs leading-5 text-[#D32F2F]">
                    Please contact us to confirm the boneless price before
                    ordering.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 border-t border-[#E9E9EB] pt-4">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#696969]">
                  {orderByKg ? "Price per kilogram" : "Your price"}
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span
                    className={`${unitPrice > 0 ? "text-3xl" : "text-lg sm:text-xl"} font-black text-[#1C1C1C]`}
                  >
                    {unitPrice > 0 ? `Rs.${unitPrice}` : "Price coming soon"}
                  </span>
                </div>
              </div>

              {cartQty === 0 ? (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={needsBonelessQuote || unitPrice <= 0}
                  className="inline-flex h-12 min-w-[148px] items-center justify-center gap-2 rounded-lg bg-[#E23744] px-5 text-sm font-bold text-white shadow-[0_8px_20px_rgba(226,55,68,0.24)] transition hover:bg-[#C62835] disabled:cursor-not-allowed disabled:bg-[#9A9A9A] sm:min-w-44"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {needsBonelessQuote
                    ? "Price required"
                    : unitPrice <= 0
                      ? "Coming soon"
                      : "Add to cart"}
                </button>
              ) : (
                <div className="flex h-12 shrink-0 items-center overflow-hidden rounded-lg border border-[#E23744] bg-white">
                  <button
                    type="button"
                    onClick={handleRemoveOne}
                    className="flex h-full w-12 items-center justify-center text-[#E23744] transition hover:bg-[#FFF1F2]"
                    aria-label="Remove one"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="min-w-14 text-center text-sm font-black text-[#1C1C1C]">
                    {cartQty}
                    {orderByKg ? (
                      <span className="ml-0.5 text-[10px]">kg</span>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className="flex h-full w-12 items-center justify-center bg-[#E23744] text-white transition hover:bg-[#C62835]"
                    aria-label="Add one"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="mt-7">
              <label
                htmlFor="special-instructions"
                className="text-xs font-bold uppercase tracking-[0.14em] text-[#696969]"
              >
                Special instructions
              </label>
              <p className="mt-1 text-xs text-[#696969]">
                Spice level, allergies, or preparation requests.
              </p>
              <textarea
                id="special-instructions"
                value={customization}
                onChange={(event) => setCustomization(event.target.value)}
                placeholder="Example: mild spice, no onions"
                rows={2}
                className="mt-3 w-full resize-none rounded-lg border border-[#E9E9EB] bg-[#F8F8F8] p-4 text-sm text-[#1C1C1C] outline-none transition placeholder:text-[#9A9A9A] focus:border-[#E23744] focus:ring-2 focus:ring-[#E23744]/10"
              />
            </div>
          </section>
        </div>

        <OfferProgressBar store="food" className="mt-6" collapsible />
      </div>

      <ProductReviews productId={dish.id} productName={dish.name} zone="food" />

      <div className="site-container pt-2 pb-5">
        <ProductFaqs faqs={FRESH_FOOD_FAQS} store="food" />
      </div>

      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </main>
  );
}
