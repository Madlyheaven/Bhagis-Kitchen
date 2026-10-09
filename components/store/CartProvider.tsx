"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CART_STORAGE_KEY, getStoredCart, type CartItem } from "@/lib/store/cart";

type CartContextValue = {
  items: CartItem[];
  cartCount: number;
  subtotal: number;
  isCartOpen: boolean;
  /** True after the first client-side render — avoids hydration flicker on cart count */
  isHydrated: boolean;
  /** Increments each time an item is added — used to trigger the cart icon shake */
  cartShakeTick: number;
  addItem: (item: Omit<CartItem, "quantity">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  openCart: () => void;
  closeCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  // ── Always start with an empty cart so SSR and the initial client render match.
  // We load from sessionStorage in the useEffect below (runs after hydration only).
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [cartShakeTick, setCartShakeTick] = useState(0);

  // ── Hydrate from sessionStorage after mount (client only) ──────────────────
  useEffect(() => {
    const handleStorageChange = () => {
      setItems(getStoredCart());
    };
    const hydrationFrame = window.requestAnimationFrame(() => {
      handleStorageChange();
      setIsHydrated(true);
    });

    window.addEventListener("bhagis-cart-updated", handleStorageChange);
    return () => {
      window.cancelAnimationFrame(hydrationFrame);
      window.removeEventListener("bhagis-cart-updated", handleStorageChange);
    };
  }, []);

  // ── Persist to sessionStorage whenever items change (after hydration) ───────
  useEffect(() => {
    if (!isHydrated) return;
    window.sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items, isHydrated]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      cartCount: items.reduce((total, item) => total + item.quantity, 0),
      subtotal: items.reduce(
        (total, item) => total + item.price * item.quantity,
        0,
      ),
      isCartOpen,
      isHydrated,
      cartShakeTick,
      addItem: (item) => {
        setItems((current) => {
          const existing = current.find((entry) => entry.id === item.id);

          if (existing) {
            return current.map((entry) =>
              entry.id === item.id
                ? { ...entry, quantity: entry.quantity + 1 }
                : entry,
            );
          }

          return [...current, { ...item, quantity: 1 }];
        });
        // Shake the cart icon instead of opening the drawer
        setCartShakeTick((t) => t + 1);
      },
      removeItem: (id) => {
        setItems((current) => current.filter((item) => item.id !== id));
      },
      updateQuantity: (id, quantity) => {
        setItems((current) =>
          current.flatMap((item) => {
            if (item.id !== id) {
              return [item];
            }

            if (quantity <= 0) {
              return [];
            }

            return [{ ...item, quantity }];
          }),
        );
      },
      openCart: () => setIsCartOpen(true),
      closeCart: () => setIsCartOpen(false),
    }),
    [isCartOpen, isHydrated, items, cartShakeTick],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }

  return context;
}
