
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Download, Search, ShoppingBag } from "lucide-react";
import { CartDrawer } from "../store/CartDrawer";
import {
  CART_UPDATED_EVENT,
  getCartCount,
  getCartSubtotal,
  getStoredCart,
  removeStoredCartItem,
  updateStoredCartQuantity,
  type CartItem,
} from "@/lib/cart";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "All Products", href: "/products" },
  {
    label: "Food & Health",
    href: "/products?q=food",
    items: [
      "Milk Malts",
      "Healthy Snacks",
      "Flavoured Makhana",
      "Cooking Essentials",
      "Kaaram Podi's",
      "Basic Health",
      "Instant Premixes",
      "Tea Blends",
    ],
  },
  { label: "Kids Special", href: "/products?q=kids" },
  { label: "Skin Care", href: "/products?q=skin" },
  { label: "Hair Care", href: "/products?q=hair" },
  { label: "Weight Management", href: "/products?q=slim" },
];

const menuPdfHref = "/bhagis-kitchen-menu.pdf";

export function Navbar() {
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const syncCart = () => setItems(getStoredCart());

    syncCart();
    window.addEventListener(CART_UPDATED_EVENT, syncCart);

    return () => window.removeEventListener(CART_UPDATED_EVENT, syncCart);
  }, []);

  const cartCount = useMemo(() => getCartCount(items), [items]);
  const subtotal = useMemo(() => getCartSubtotal(items), [items]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-[0_2px_20px_rgba(0,0,0,0.07)]">
        <div className="site-container flex h-16 items-center gap-4 md:h-17 md:gap-8">
          <Link href="/" className="flex items-center gap-2 whitespace-nowrap">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1B4332] to-[#40916C] text-xl text-white">
              BK
            </div>
            <div className="leading-tight">
              <span className="block font-serif text-[15px] font-semibold tracking-[0.3px] text-[#1B4332] md:text-[17px]">
                Bhagi&apos;s Kitchen
              </span>
              <span className="text-[9px] uppercase tracking-[0.16em] text-[#7A9580]">
                Homestyle Food & Care
              </span>
            </div>
          </Link>

          <nav className="hidden flex-1 items-center md:flex">
            <ul className="flex flex-1 items-center gap-1 text-xs font-semibold text-[#1A2614]">
              {navLinks.map((item) => (
                <li key={item.label} className="relative">
                  {item.items ? (
                    <div className="group inline-flex h-9 items-center rounded-md px-2.5 hover:bg-[#D8F3DC]">
                      <Link href={item.href ?? "/products"} className="flex items-center gap-1 text-xs font-semibold">
                        <span>{item.label}</span>
                        <span className="text-[10px] text-[#7A9580]">v</span>
                      </Link>
                      <div className="invisible absolute left-0 top-full z-30 mt-1 w-56 rounded-xl border border-[#D4E8DA] bg-white p-1 text-xs text-[#3D5240] opacity-0 shadow-xl transition group-hover:visible group-hover:opacity-100">
                        {item.items.map((child) => (
                          <Link
                            key={child}
                            href={"/products?q=" + encodeURIComponent(child)}
                            className="block w-full rounded-md px-3 py-2 text-left hover:bg-[#F0FAF3] hover:text-[#1B4332]"
                          >
                            {child}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <Link
                      href={item.href ?? "/products"}
                      className="inline-flex h-9 items-center rounded-md px-2.5 text-xs font-semibold hover:bg-[#D8F3DC] hover:text-[#1B4332]"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center rounded-full border border-[#D4E8DA] bg-[#F9F5ED] px-3 py-1.5 text-xs text-[#7A9580] md:flex">
              <Search className="mr-1.5 h-3.5 w-3.5" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products..."
                className="w-36 border-none bg-transparent text-[11px] text-[#1A2614] outline-none placeholder:text-[#7A9580]"
              />
              <Link
                href={query.trim() ? "/products?q=" + encodeURIComponent(query.trim()) : "/products"}
                className="ml-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#2D6A4F]"
              >
                Go
              </Link>
            </div>

            <a
              href={menuPdfHref}
              download
              className="hidden items-center gap-1 rounded-full border-2 border-[#D4E8DA] px-3 py-1.5 text-[11px] font-bold text-[#1B4332] md:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
              Download Menu
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative inline-flex items-center gap-1 rounded-full bg-[#1B4332] px-3 py-1.5 text-[11px] font-bold text-white"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Cart</span>
              <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#E07B00] px-1 text-[9px] font-extrabold text-white">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        items={items}
        subtotal={subtotal}
        onRemoveItem={removeStoredCartItem}
        onUpdateQuantity={updateStoredCartQuantity}
      />
    </>
  );
}
