export type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category?: string;
  /** The quantity/variant label shown to the user, e.g. '250g', '10 Piece', '1 Bar' */
  quantityLabel?: string;
  /** Net product weight in grams for this variant (excl. packaging). Used for shipping calculation. */
  weightGrams?: number;
  slug?: string;
  imageKey?: string;
};


export const CART_STORAGE_KEY = "bhagis-kitchen-cart";
export const CART_UPDATED_EVENT = "bhagis-cart-updated";

// Bump this any time the CartItem shape changes in a breaking way.
// All users with an older stored version will get a fresh empty cart on next visit.
const CART_VERSION = "v2";
const CART_VERSION_KEY = "bhagis-kitchen-cart-version";

export function getStoredCart() {
  if (typeof window === "undefined") {
    return [] as CartItem[];
  }

  try {
    // Clear cart if it was stored by an older code version
    const storedVersion = window.sessionStorage.getItem(CART_VERSION_KEY);
    if (storedVersion !== CART_VERSION) {
      window.sessionStorage.removeItem(CART_STORAGE_KEY);
      window.sessionStorage.setItem(CART_VERSION_KEY, CART_VERSION);
      return [] as CartItem[];
    }

    const stored = window.sessionStorage.getItem(CART_STORAGE_KEY);
    return stored ? (JSON.parse(stored) as CartItem[]) : [];
  } catch {
    window.sessionStorage.removeItem(CART_STORAGE_KEY);
    return [] as CartItem[];
  }
}

export function saveCart(items: CartItem[]) {
  window.sessionStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function addItemToCart(item: Omit<CartItem, "quantity">) {
  const current = getStoredCart();
  const existing = current.find((entry) => entry.id === item.id);

  if (existing) {
    saveCart(
      current.map((entry) =>
        entry.id === item.id
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry,
      ),
    );
    return;
  }

  saveCart([...current, { ...item, quantity: 1 }]);
}

export function updateStoredCartQuantity(id: string, quantity: number) {
  saveCart(
    getStoredCart().flatMap((item) => {
      if (item.id !== id) {
        return [item];
      }

      if (quantity <= 0) {
        return [];
      }

      return [{ ...item, quantity }];
    }),
  );
}

export function removeStoredCartItem(id: string) {
  saveCart(getStoredCart().filter((item) => item.id !== id));
}

export function getCartCount(items: CartItem[]) {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function getCartSubtotal(items: CartItem[]) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}
