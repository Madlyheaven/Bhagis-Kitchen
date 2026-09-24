"use client";

import { useState, useEffect } from "react";
import { notFound, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { foodMenu } from "@/data/food-menu";
import { useFoodCart } from "@/lib/food/cart";
import { ProductFaqs } from "@/components/store/ProductFaqs";
import { ProductReviewsPanel } from "@/components/store/ProductImageGallery";
import { CartSheet } from "@/components/food/CartSheet";

const FRESH_FOOD_FAQS = [
  {
    question: "Is the food actually fresh?",
    answer: "Yes! We make it right after you order. The only thing frozen here is our ice cream, which we don't sell."
  },
  {
    question: "How spicy is 'extra spicy'?",
    answer: "Spicy enough to make you reconsider your life choices, but delicious enough to make you do it again."
  },
  {
    question: "Can I order 50 family packs for a party in 10 minutes?",
    answer: "We are chefs, not magicians! For bulk orders, please give us at least 2 days notice."
  },
  {
    question: "Why don't you serve pizza?",
    answer: "Because our grandmas would disown us. We stick to authentic, finger-licking Indian food!"
  }
];

export function FreshFoodProductClient({ id }: { id: string }) {
  const router = useRouter();
  const dish = foodMenu.find((d) => d.id === id);
  const { addItem, removeOne, items, totalCount, totalPrice } = useFoodCart();
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Total quantity of this dish across all cart entries (any variant/add-on combo)
  const cartQty = items.filter((i) => i.dish.id === id).reduce((s, i) => s + i.quantity, 0);

  // Listen for the navbar Cart button event
  useEffect(() => {
    const handler = () => setIsCartOpen(true);
    window.addEventListener("foodzone-open-cart", handler);
    return () => window.removeEventListener("foodzone-open-cart", handler);
  }, []);

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [customization, setCustomization] = useState("");
  const [bonePreference, setBonePreference] = useState<"bone" | "boneless">("bone");

  if (!dish) {
    return notFound();
  }

  const hasVariants = dish.variants && dish.variants.length > 0;
  const currentVariant = hasVariants ? dish.variants![selectedVariantIdx] : null;
  const basePrice = currentVariant ? currentVariant.price : dish.price;

  // Resolve the effective boneless price (per-variant or flat)
  const bp = dish.bonelessPricing;
  const hasBonelessToggle = !!bp;
  const bonelessPrice = bp
    ? (currentVariant && bp.variantBonelessPrices)
      ? (bp.variantBonelessPrices[currentVariant.label] ?? bp.bonelessPrice)
      : bp.bonelessPrice
    : 0;
  const bonelessPriceTBD = bonelessPrice === 0;

  const unitPrice =
    hasBonelessToggle && bonePreference === "boneless" && !bonelessPriceTBD
      ? bonelessPrice
      : basePrice;

  // Resolve serving qty & raw meat qty: variant-level overrides dish-level
  const resolvedServingQty =
    (currentVariant as any)?.servingQty || dish.servingQty || null;
  const resolvedRawMeatQty =
    (currentVariant as any)?.rawMeatQty || dish.rawMeatQty || null;
  // Resolve original (MRP) price for showing savings
  const resolvedOriginalPrice: number | null =
    (currentVariant as any)?.originalPrice ?? dish.originalPrice ?? null;
  const savings = resolvedOriginalPrice && resolvedOriginalPrice > unitPrice
    ? resolvedOriginalPrice - unitPrice : null;

  const handleAddToCart = () => {
    const boneNote = hasBonelessToggle
      ? bonePreference === "boneless"
        ? `[Boneless]`
        : `[With Bone]`
      : "";
    const fullCustomization = [boneNote, customization].filter(Boolean).join(" ");
    const customId = [dish.id, currentVariant?.label, boneNote, customization].filter(Boolean).join("--");
    addItem({ id: customId, dish, variantLabel: currentVariant?.label, customization: fullCustomization, itemPrice: unitPrice });
  };

  // Remove one from the first matching cart entry for this dish
  const handleRemoveOne = () => {
    const firstMatch = items.find((i) => i.dish.id === id);
    if (firstMatch) removeOne(firstMatch.id);
  };

  return (
    <main className="bg-[#FFFDF7] min-h-screen py-8 sm:py-10">
      <div className="site-container">

        <button
          onClick={() => router.back()}
          className="mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-[#40916C] transition hover:text-[#1B4332]"
        >
          <ChevronLeft className="h-4 w-4" /> Back to Menu
        </button>

        <div className="flex flex-col gap-8 md:grid md:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] md:items-start lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          {/* Left col top: Emoji Hero */}
          <section className="order-1 md:col-start-1 md:row-start-1">
            <div className={`flex aspect-square w-full items-center justify-center rounded-[30px] bg-gradient-to-br ${dish.gradient} text-[120px] sm:text-[180px] shadow-[0_18px_45px_rgba(27,67,50,0.06)]`}>
              {dish.emoji}
            </div>
          </section>

          {/* Right: Info and Config */}
          <section className="order-2 space-y-6 md:col-start-2 md:row-span-2">
            <div className="rounded-[30px] bg-white p-6 shadow-[0_18px_45px_rgba(27,67,50,0.06)] sm:p-8">

              <div className="flex flex-wrap gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#40916C]">
                  {dish.dietType === "veg" ? "Pure Veg" : "Non-Veg"}
                </p>
                {dish.isChefSpecial && (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#D97706]">
                    Chef Special
                  </p>
                )}
              </div>

              <h1 className="mt-3 font-serif text-3xl font-semibold text-[#101A0D] sm:text-4xl">
                {dish.name}
              </h1>

              {/* Info badges — update live when variant changes */}
              {(resolvedServingQty || resolvedRawMeatQty) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {resolvedServingQty && (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FAF3] border border-[#C8E6D0] px-3 py-1">
                      <span className="text-[11px]">🍽️</span>
                      <span className="text-[11px] font-semibold text-[#1B4332] uppercase tracking-wider">
                        Serving: {resolvedServingQty}
                      </span>
                    </div>
                  )}
                  {resolvedRawMeatQty && (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF8F0] border border-[#FDDCB5] px-3 py-1">
                      <span className="text-[11px]">🥩</span>
                      <span className="text-[11px] font-semibold text-[#92400E] uppercase tracking-wider">
                        {resolvedRawMeatQty}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Per-kg rate row — shows bone vs boneless rates for starters */}
              {(dish.pricePerKg || bp?.bonelessPricePerKg) && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {dish.pricePerKg && dish.pricePerKg > 0 && (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F5] border border-[#E0E0E0] px-3 py-1">
                      <span className="text-[11px]">🍖</span>
                      <span className="text-[11px] font-semibold text-[#555] uppercase tracking-wider">
                        With Bone: ₹{dish.pricePerKg}/kg
                      </span>
                    </div>
                  )}
                  {bp?.bonelessPricePerKg && bp.bonelessPricePerKg > 0 && (
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3E0] border border-[#FFD180] px-3 py-1">
                      <span className="text-[11px]">✂️</span>
                      <span className="text-[11px] font-semibold text-[#E65100] uppercase tracking-wider">
                        Boneless: ₹{bp.bonelessPricePerKg}/kg
                      </span>
                    </div>
                  )}
                </div>
              )}

              <p className="mt-4 text-base leading-8 text-[#4F664E]">
                {dish.description}
              </p>

              {/* Variants */}
              {hasVariants && (
                <div className="mt-8">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A9580] mb-4">
                    Choose a Size
                  </h2>
                  <div className="flex flex-wrap gap-3">
                    {dish.variants!.map((v, i) => {
                      const isSelected = selectedVariantIdx === i;
                      const vOriginal = (v as any).originalPrice as number | undefined;
                      const vSave = vOriginal && vOriginal > v.price ? vOriginal - v.price : null;
                      return (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() => setSelectedVariantIdx(i)}
                          className={`rounded-2xl border px-4 py-3 text-left transition ${isSelected
                            ? "border-[#1B4332] bg-[#1B4332] text-white shadow-[0_12px_30px_rgba(27,67,50,0.18)]"
                            : "border-[#D4E8DA] bg-[#F9F5ED] text-[#1A2614]"
                            }`}
                        >
                          <p
                            className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${isSelected ? "text-white/80" : "text-[#7A9580]"
                              }`}
                          >
                            {v.label} ({v.serves})
                          </p>
                          <div className="mt-1 flex items-baseline gap-1.5">
                            {vOriginal && <span className={`text-xs line-through ${isSelected ? "text-white/50" : "text-[#93959F]"}`}>Rs. {vOriginal}</span>}
                            <span className="text-lg font-extrabold">Rs. {v.price}</span>
                          </div>
                          {vSave && (
                            <span className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                              isSelected ? "bg-white/20 text-white" : "bg-[#E8F5E9] text-[#2E7D32]"
                            }`}>Save ₹{vSave}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bone / Boneless Toggle */}
              {hasBonelessToggle && (
                <div className="mt-8">
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A9580] mb-4">
                    {bp!.boneLabel ?? "With Bone"} &amp; {bp!.bonelessLabel ?? "Boneless"} Options
                  </h2>
                  <div className="flex gap-3">
                    {/* With Bone */}
                    <button
                      id="bone-option-btn"
                      type="button"
                      onClick={() => setBonePreference("bone")}
                      className={`flex-1 rounded-2xl border px-4 py-3 text-center transition ${
                        bonePreference === "bone"
                          ? "border-[#1B4332] bg-[#1B4332] text-white shadow-[0_12px_30px_rgba(27,67,50,0.18)]"
                          : "border-[#D4E8DA] bg-[#F9F5ED] text-[#1A2614]"
                      }`}
                    >
                      <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                        bonePreference === "bone" ? "text-white/80" : "text-[#7A9580]"
                      }`}>
                        🍖 {bp!.boneLabel ?? "With Bone"}
                      </p>
                      <p className="mt-1 text-lg font-extrabold">
                        Rs. {basePrice}
                      </p>
                    </button>

                    {/* Boneless */}
                    <button
                      id="boneless-option-btn"
                      type="button"
                      onClick={() => setBonePreference("boneless")}
                      className={`flex-1 rounded-2xl border px-4 py-3 text-center transition ${
                        bonePreference === "boneless"
                          ? "border-[#E23744] bg-[#E23744] text-white shadow-[0_12px_30px_rgba(226,55,68,0.2)]"
                          : "border-[#D4E8DA] bg-[#F9F5ED] text-[#1A2614]"
                      }`}
                    >
                      <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                        bonePreference === "boneless" ? "text-white/80" : "text-[#7A9580]"
                      }`}>
                        ✂️ {bp!.bonelessLabel ?? "Boneless"}
                      </p>
                      <p className="mt-1 text-lg font-extrabold">
                        {bonelessPriceTBD ? (
                          <span className="text-sm font-semibold">
                            {bonePreference === "boneless" ? "📞 Call us" : "Tap to check"}
                          </span>
                        ) : (
                          `Rs. ${bonelessPrice}`
                        )}
                      </p>
                    </button>
                  </div>

                  {/* TBD notice */}
                  {bonelessPriceTBD && bonePreference === "boneless" && (
                    <p className="mt-3 text-xs text-[#E23744] font-medium">
                      ⚠️ Boneless price for this item is not listed yet — please call us to confirm before ordering.
                    </p>
                  )}
                </div>
              )}

              {/* Customization */}
              <div className="mt-8">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A9580] mb-2">
                  Special Instructions
                </h2>
                <p className="mb-4 text-xs text-[#7A9580]">Please mention any specific requirements (e.g., less spicy, extra onions).</p>
                <textarea
                  value={customization}
                  onChange={e => setCustomization(e.target.value)}
                  placeholder="e.g. Make it extra spicy..."
                  className="w-full rounded-[20px] border border-[#D4E8DA] bg-[#F9F5ED] p-5 text-[15px] text-[#101A0D] placeholder:text-[#A3B3A6] focus:border-[#1B4332] focus:outline-none focus:ring-1 focus:ring-[#1B4332]"
                  rows={3}
                />
              </div>

              {/* Purchase Panel */}
              <div className="mt-10 pt-8 border-t border-[#E6EFE8]">
                <div className="flex items-center justify-between gap-4">
                  {/* Total Price */}
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A9580]">
                      {cartQty > 0 ? "In Cart" : "Price"}
                    </p>
                    {resolvedOriginalPrice && resolvedOriginalPrice > unitPrice && (
                      <p className="text-sm text-[#93959F] line-through">Rs. {resolvedOriginalPrice}</p>
                    )}
                    <p className="text-3xl font-extrabold text-[#101A0D]">
                      Rs. {cartQty > 0 ? unitPrice * cartQty : unitPrice}
                    </p>
                    {savings && (
                      <span className="mt-1 inline-block rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[11px] font-bold text-[#2E7D32]">
                        You save ₹{savings}!
                      </span>
                    )}
                    {cartQty > 0 && (
                      <p className="mt-0.5 text-xs text-[#7A9580]">
                        Rs. {unitPrice} each
                      </p>
                    )}
                  </div>

                  {/* CTA */}
                  {cartQty === 0 ? (
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      className="rounded-full bg-[#E23744] px-8 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#c41e2e] active:scale-[0.98]"
                    >
                      Add to Cart
                    </button>
                  ) : (
                    <div className="flex items-center overflow-hidden rounded-full border-2 border-[#E23744]">
                      <button
                        type="button"
                        onClick={handleRemoveOne}
                        className="flex h-11 w-11 items-center justify-center text-xl font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                      >
                        −
                      </button>
                      <span className="min-w-[2rem] text-center text-base font-extrabold text-[#282C3F]">
                        {cartQty}
                      </span>
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="flex h-11 w-11 items-center justify-center text-xl font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </section>

          {/* Left col bottom: Reviews — order-3 on mobile so it appears after Info */}
          <section className="order-3 md:col-start-1 md:row-start-2">
            <ProductReviewsPanel />
          </section>
        </div>

        {/* FAQs */}
        <div className="mt-8 mb-16 md:mt-16">
          <ProductFaqs faqs={FRESH_FOOD_FAQS} />
        </div>
      </div>


      {/* Cart sheet */}
      <CartSheet isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </main>
  );
}
