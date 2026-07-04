"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/store/CartProvider";
import { slugifyProductName } from "@/lib/product-content";

type PriceOption = {
  quantity: string;
  price: number;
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
  const { addItem } = useCart();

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
              <p className="mt-1 text-lg font-extrabold">Rs. {option.price}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A9580]">
            Selected Variant
          </p>
          <p className="mt-1 text-sm font-semibold text-[#35533B]">
            {selectedOption.quantity}
          </p>
          <p className="text-3xl font-extrabold text-[#101A0D]">
            Rs. {selectedOption.price}
          </p>
        </div>

        <Button
          onClick={() =>
            addItem({
              id: cartId,
              name: cartName,
              price: selectedOption.price,
              category,
            })
          }
          className="rounded-full bg-[#1B4332] px-6 py-3 text-sm font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F]"
        >
          Add to Cart
        </Button>
      </div>
    </div>
  );
}
