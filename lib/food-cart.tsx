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
  name: string;
  price: number;
};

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

export function FoodCartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<FoodCartItem[]>([]);

  const value = useMemo<FoodCartContextValue>(
    () => ({
      items,
      totalCount: items.reduce((t, i) => t + i.quantity, 0),
      totalPrice: items.reduce((t, i) => t + i.itemPrice * i.quantity, 0),
      addItem: (newItem, quantityToAdd = 1) => {
        setItems((prev) => {
          const existing = prev.find((i) => i.id === newItem.id);
          if (existing) {
            return prev.map((i) =>
              i.id === newItem.id ? { ...i, quantity: i.quantity + quantityToAdd } : i,
            );
          }
          return [...prev, { ...newItem, quantity: quantityToAdd }];
        });
      },
      incrementQuantity: (id) => {
        setItems((prev) =>
          prev.map((i) => (i.id === id ? { ...i, quantity: i.quantity + 1 } : i))
        );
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
    <FoodCartContext.Provider value={value}>{children}</FoodCartContext.Provider>
  );
}

export function useFoodCart() {
  const ctx = useContext(FoodCartContext);
  if (!ctx) throw new Error("useFoodCart must be used within FoodCartProvider");
  return ctx;
}
