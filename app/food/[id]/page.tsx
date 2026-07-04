"use client";

import { useState } from "react";
import { notFound, useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { foodMenu } from "@/data/food-menu";
import { useFoodCart, type FoodAddOn } from "@/lib/food-cart";
import { ProductFaqs } from "@/components/store/ProductFaqs";

const ADD_ONS: FoodAddOn[] = [
  { name: "Extra Mayonnaise", price: 30 },
  { name: "Extra Raita", price: 20 },
  { name: "Extra Gongura", price: 20 },
];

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
    answer: "We are chefs, not magicians! For bulk orders, please give us at least a day's notice."
  },
  {
    question: "Why don't you serve pizza?",
    answer: "Because our grandmas would disown us. We stick to authentic, finger-licking Indian food!"
  }
];

export default function FreshFoodProductPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const dish = foodMenu.find((d) => d.id === params.id);
  const { addItem } = useFoodCart();
  
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [customization, setCustomization] = useState("");
  const [quantity, setQuantity] = useState(1);

  if (!dish) {
    return notFound();
  }

  const hasVariants = dish.variants && dish.variants.length > 0;
  const currentVariant = hasVariants ? dish.variants![selectedVariantIdx] : null;
  const basePrice = currentVariant ? currentVariant.price : dish.price;
  const addOnsTotal = selectedAddOns.reduce((sum, name) => sum + (ADD_ONS.find(a => a.name === name)?.price || 0), 0);
  const unitPrice = basePrice + addOnsTotal;

  const toggleAddOn = (name: string) => {
    setSelectedAddOns(prev => prev.includes(name) ? prev.filter(n => n !== name) : [...prev, name]);
  };

  const handleAddToCart = () => {
    const addOnObjects = selectedAddOns.map(name => ADD_ONS.find(a => a.name === name)!).filter(Boolean);
    const customId = [dish.id, currentVariant?.label, ...selectedAddOns, customization].filter(Boolean).join("--");

    addItem({
      id: customId,
      dish,
      variantLabel: currentVariant?.label,
      addOns: addOnObjects,
      customization,
      itemPrice: unitPrice,
    }, quantity);

    router.back();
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
          {/* Left: Emoji Hero */}
          <section className="order-1 flex flex-col md:col-start-1 md:row-start-1 h-full">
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
                      return (
                        <button
                          key={v.label}
                          type="button"
                          onClick={() => setSelectedVariantIdx(i)}
                          className={`rounded-2xl border px-4 py-3 text-left transition ${
                            isSelected
                              ? "border-[#1B4332] bg-[#1B4332] text-white shadow-[0_12px_30px_rgba(27,67,50,0.18)]"
                              : "border-[#D4E8DA] bg-[#F9F5ED] text-[#1A2614]"
                          }`}
                        >
                          <p
                            className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                              isSelected ? "text-white/80" : "text-[#7A9580]"
                            }`}
                          >
                            {v.label} ({v.serves})
                          </p>
                          <p className="mt-1 text-lg font-extrabold">Rs. {v.price}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add-ons */}
              <div className="mt-8">
                <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A9580] mb-4">
                  Add-ons
                </h2>
                <div className="flex flex-wrap gap-3">
                  {ADD_ONS.map(addon => {
                    const isSelected = selectedAddOns.includes(addon.name);
                    return (
                      <button
                        key={addon.name}
                        type="button"
                        onClick={() => toggleAddOn(addon.name)}
                        className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                          isSelected
                            ? "border-[#1B4332] bg-[#1B4332] text-white shadow-[0_12px_30px_rgba(27,67,50,0.18)]"
                            : "border-[#D4E8DA] bg-[#F9F5ED] text-[#1A2614]"
                        }`}
                      >
                        <div className={`flex h-5 w-5 items-center justify-center rounded-sm border ${isSelected ? "border-white bg-[#1B4332]" : "border-[#7A9580] bg-white"}`}>
                          {isSelected && (
                            <svg className="h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <div>
                          <p
                            className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${
                              isSelected ? "text-white/80" : "text-[#7A9580]"
                            }`}
                          >
                            {addon.name}
                          </p>
                          <p className="mt-1 text-base font-extrabold">+ Rs. {addon.price}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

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
                <div className="flex flex-wrap items-center gap-6">
                  
                  {/* Quantity */}
                  <div className="flex h-12 w-32 items-center overflow-hidden rounded-full border border-[#D4E8DA] bg-[#F9F5ED]">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="flex h-full w-10 items-center justify-center text-lg text-[#35533B] transition hover:bg-[#E6EFE8]"
                    >
                      −
                    </button>
                    <span className="flex-1 text-center font-bold text-[#101A0D]">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="flex h-full w-10 items-center justify-center text-lg text-[#35533B] transition hover:bg-[#E6EFE8]"
                    >
                      +
                    </button>
                  </div>

                  {/* Total & CTA */}
                  <div className="flex flex-wrap items-center gap-4 ml-auto">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A9580]">
                        Total Price
                      </p>
                      <p className="text-3xl font-extrabold text-[#101A0D]">
                        Rs. {unitPrice * quantity}
                      </p>
                    </div>

                    <button
                      onClick={handleAddToCart}
                      className="rounded-full bg-[#1B4332] px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white transition hover:bg-[#2D6A4F] active:scale-[0.98]"
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>

            </div>
          </section>
        </div>

        {/* FAQs */}
        <div className="mt-8 mb-16 md:mt-16">
          <ProductFaqs faqs={FRESH_FOOD_FAQS} />
        </div>
      </div>
    </main>
  );
}
