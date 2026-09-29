"use client";

import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Dish } from "@/data/food-menu";

export type FoodAddOn = {
  id: string;
  name: string;
  price: number;
};

export const FOOD_CART_LIMITS = {
  maxQuantityPerItem: 15,
  maxFoodItemTypes: 10,
} as const;

export const FOOD_ADD_ONS: FoodAddOn[] = [
  { id: "extra-raita", name: "Extra Raita", price: 20 },
  { id: "extra-gongura", name: "Extra Gongura", price: 20 },
];

export type FoodCartItem = {
  id: string;
  dish: Dish;
  variantLabel?: string;
  addOns?: FoodAddOn[];
  customization?: string;
  quantity: number;
  itemPrice: number;
};

export type FoodCartContextValue = {
  items: FoodCartItem[];
  totalCount: number;
  totalPrice: number;
  addItem: (item: Omit<FoodCartItem, "quantity">, quantityToAdd?: number) => void;
  incrementQuantity: (id: string) => void;
  removeOne: (id: string) => void;
  removeItem: (id: string) => void;
  getQuantity: (id: string) => number;
  clearCart: () => void;
};

const FoodCartContext = createContext<FoodCartContextValue | null>(null);

const WHATSAPP_BULK_ORDER_TEXT =
  "Hi! I want to place a larger Pulavs & Curries order beyond the cart limit. Can you help me?";

function isAddOnCartItem(item: Pick<FoodCartItem, "id">) {
  return item.id.startsWith("addon--");
}

function getFoodTypeCount(items: FoodCartItem[]) {
  return new Set(
    items.filter((item) => !isAddOnCartItem(item)).map((item) => item.dish.id),
  ).size;
}

function getAddOnDish(addOn: FoodAddOn): Dish {
  return {
    id: `addon--${addOn.id}`,
    name: addOn.name,
    category: "Combos",
    price: addOn.price,
    description: "Pulavs & Curries add-on",
    dietType: "veg",
    emoji: "+",
    gradient: "from-[#FFF7ED] to-[#FFE0B2]",
  };
}

export function getAddOnCartItem(addOn: FoodAddOn): Omit<FoodCartItem, "quantity"> {
  return {
    id: `addon--${addOn.id}`,
    dish: getAddOnDish(addOn),
    itemPrice: addOn.price,
  };
}

export function FoodCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<FoodCartItem[]>([]);
  const [limitNotice, setLimitNotice] = useState<"quantity" | "types" | null>(
    null,
  );

  const whatsappNumber =
    typeof window !== "undefined"
      ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392")
      : "918978298392";

  const whatsappHref = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    WHATSAPP_BULK_ORDER_TEXT,
  )}`;

  const showQuantityLimit = () => setLimitNotice("quantity");
  const showTypeLimit = () => setLimitNotice("types");

  const value = useMemo<FoodCartContextValue>(
    () => ({
      items,
      totalCount: items.reduce((t, i) => t + i.quantity, 0),
      totalPrice: items.reduce((t, i) => t + i.itemPrice * i.quantity, 0),
      addItem: (newItem, quantityToAdd = 1) => {
        setItems((prev) => {
          const existing = prev.find((i) => i.id === newItem.id);
          if (existing) {
            const nextQuantity = existing.quantity + quantityToAdd;
            if (nextQuantity > FOOD_CART_LIMITS.maxQuantityPerItem) {
              showQuantityLimit();
            }
            return prev.map((i) =>
              i.id === newItem.id
                ? {
                    ...i,
                    quantity: Math.min(
                      nextQuantity,
                      FOOD_CART_LIMITS.maxQuantityPerItem,
                    ),
                  }
                : i,
            );
          }
          const isNewFoodType =
            !isAddOnCartItem(newItem) &&
            !prev.some(
              (item) =>
                !isAddOnCartItem(item) && item.dish.id === newItem.dish.id,
            );
          if (
            isNewFoodType &&
            getFoodTypeCount(prev) >= FOOD_CART_LIMITS.maxFoodItemTypes
          ) {
            showTypeLimit();
            return prev;
          }
          if (quantityToAdd > FOOD_CART_LIMITS.maxQuantityPerItem) {
            showQuantityLimit();
          }
          return [
            ...prev,
            {
              ...newItem,
              quantity: Math.min(
                quantityToAdd,
                FOOD_CART_LIMITS.maxQuantityPerItem,
              ),
            },
          ];
        });
      },
      incrementQuantity: (id) => {
        setItems((prev) => {
          const existing = prev.find((item) => item.id === id);
          if (existing && existing.quantity >= FOOD_CART_LIMITS.maxQuantityPerItem) {
            showQuantityLimit();
          }
          return prev.map((i) =>
            i.id === id
              ? {
                  ...i,
                  quantity: Math.min(
                    i.quantity + 1,
                    FOOD_CART_LIMITS.maxQuantityPerItem,
                  ),
                }
              : i,
          );
        });
      },
      removeOne: (id) => {
        setItems((prev) =>
          prev.flatMap((i) => {
            if (i.id !== id) return [i];
            if (i.quantity <= 1) return [];
            return [{ ...i, quantity: i.quantity - 1 }];
          }),
        );
      },
      removeItem: (id) => {
        setItems((prev) => prev.filter((i) => i.id !== id));
      },
      getQuantity: (id) => items.find((i) => i.id === id)?.quantity ?? 0,
      clearCart: () => setItems([]),
    }),
    [items],
  );

  return (
    <FoodCartContext.Provider value={value}>
      {children}
      {limitNotice && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/45 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-center shadow-2xl">
            <p className="text-lg font-extrabold text-[#282C3F]">
              Maximum limit reached
            </p>
            <p className="mt-2 text-sm leading-6 text-[#686B78]">
              {limitNotice === "quantity"
                ? `You can add up to ${FOOD_CART_LIMITS.maxQuantityPerItem} quantity for each item.`
                : `You can order up to ${FOOD_CART_LIMITS.maxFoodItemTypes} food item types in one cart.`}
            </p>
            <p className="mt-2 text-sm font-semibold text-[#282C3F]">
              Do you want to add more items? Contact us via WhatsApp.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setLimitNotice(null)}
                className="flex-1 rounded-xl border border-[#E8E8E8] px-4 py-3 text-sm font-bold text-[#686B78] transition hover:border-[#E23744] hover:text-[#E23744]"
              >
                Continue
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                onClick={() => setLimitNotice(null)}
                className="flex-1 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1eb558]"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </FoodCartContext.Provider>
  );
}

export function useFoodCart() {
  const ctx = useContext(FoodCartContext);
  if (!ctx) throw new Error("useFoodCart must be used within FoodCartProvider");
  return ctx;
}

