"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/store/CartProvider";
import { slugifyProductName } from "@/lib/product-content";
import { getChocolateSalePrice, CHOCOLATE_SALE_BADGE } from "@/lib/chocolate-sale";

type PriceOption = {
  quantity: string;
  price: number;
  weightGrams?: number;
};

type ProductPurchasePanelProps = {
  name: string;
  category: string;
  priceOptions: PriceOption[];
};

export function ProductPurchasePanel({
  name,
  category,
  priceOptions,
}: ProductPurchasePanelProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { items, addItem, updateQuantity } = useCart();

  const selectedOption = useMemo(
    () => priceOptions[selectedIndex] ?? priceOptions[0],
    [priceOptions, selectedIndex],
  );

  if (!selectedOption) {
    return null;
  }

  const cartId = `${slugifyProductName(name)}-${slugifyProductName(selectedOption.quantity)}`;
  const cartName = `${name} - ${selectedOption.quantity}`;

  return (
    <div className="mt-6">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#7A9580]">
        Choose a Variant
      </p>

      <div className="mt-3 flex flex-wrap gap-3">
        {priceOptions.map((option, index) => {
          const isSelected = index === selectedIndex;

          return (
            <button
              key={option.quantity}
              type="button"
              onClick={() => setSelectedIndex(index)}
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
                {option.quantity}
              </p>
              <p className="mt-1 text-lg font-extrabold">
                {(() => {
                  const saleInfo = getChocolateSalePrice(option.price, name);
                  if (saleInfo.isOnSale) {
                    return (
                      <>
                        <span className={`text-xs line-through mr-1.5 ${isSelected ? "text-white/60" : "text-red-400 opacity-70"}`}>Rs. {saleInfo.originalPrice}</span>
                        Rs. {saleInfo.price}
                      </>
                    );
                  }
                  return <>Rs. {option.price}</>;
                })()}
              </p>
            </button>
          );
        })}
      </div>

      {/* ── Price + cart action ─────────────────────────────────────────── */}
      {(() => {
        const cartItem = items.find((entry) => entry.id === cartId);
        const inCartQty = cartItem?.quantity ?? 0;
        const saleInfo = getChocolateSalePrice(selectedOption.price, name);
        const finalPrice = saleInfo.price;

        return (
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A9580]">
                Selected Variant
              </p>
              <p className="mt-1 text-sm font-semibold text-[#35533B]">
                {selectedOption.quantity}
              </p>
              <p className="text-3xl font-extrabold text-[#101A0D]">
                {saleInfo.isOnSale ? (
                  <>
                    <span className="text-lg line-through text-red-500 mr-2 opacity-70">Rs. {saleInfo.originalPrice}</span>
                    Rs. {finalPrice}
                  </>
                ) : (
                  <>Rs. {selectedOption.price}</>
                )}
              </p>
              {saleInfo.isOnSale && (
                <div className="mt-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                  {CHOCOLATE_SALE_BADGE}
                </div>
              )}
              {selectedOption.weightGrams && (
                <p className="mt-1.5 text-[11px] text-[#7A9580]">
                  📦 Approx. weight: {selectedOption.weightGrams}g
                </p>
              )}
            </div>

            {inCartQty > 0 ? (
              // Quantity stepper — shown when variant is already in cart
              <div className="animate-stepper-pop inline-flex items-center overflow-hidden rounded-full border-2 border-[#1B4332] bg-[#1B4332] shadow-lg">
                <button
                  type="button"
                  aria-label="Remove one"
                  onClick={() => updateQuantity(cartId, inCartQty - 1)}
                  className="flex h-11 w-11 items-center justify-center text-white transition-colors hover:bg-[#2D6A4F] active:bg-[#0d2b1d] text-lg font-bold"
                >
                  −
                </button>
                <span className="min-w-[2rem] text-center text-[15px] font-extrabold text-white">
                  {inCartQty}
                </span>
                <button
                  type="button"
                  aria-label="Add one more"
                  onClick={() => updateQuantity(cartId, inCartQty + 1)}
                  className="flex h-11 w-11 items-center justify-center text-white transition-colors hover:bg-[#2D6A4F] active:bg-[#0d2b1d] text-lg font-bold"
                >
                  +
                </button>
              </div>
            ) : (
              // Add to Cart button — shown when variant is NOT in cart
              <Button
                onClick={() =>
                  addItem({
                    id: cartId,
                    name: cartName,
                    price: finalPrice,
                    category,
                    quantityLabel: selectedOption.quantity, // e.g. "250g", "10 Piece", "1 Bar"
                    weightGrams: selectedOption.weightGrams, // net product weight for shipping
                    slug: slugifyProductName(name),
                  })

                }
                className="rounded-full bg-[#1B4332] px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F]"
              >
                Add to Cart
              </Button>
            )}
          </div>
        );
      })()}
    </div>
  );
}
