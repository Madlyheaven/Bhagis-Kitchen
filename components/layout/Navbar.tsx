"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ChevronDown,
  Download,
  Menu,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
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
    label: "Shop by Category",
    href: "/products",
    items: [
      "Malts and Mixes",
      "Guilt Free Sweets",
      "Dry Fruit Snacks",
      "Chocolates",
      "Veg Pickles",
      "Non Veg Pickles",
      "Spices and Powders",
      "Hair Oils",
      "Combo Packs",
    ],
  },
  { label: "Kids Special", href: "/products?q=kids" },
  { label: "Skin Care", href: "/products?q=skin" },
  { label: "Hair Care", href: "/products?q=hair" },
  { label: "Weight Management", href: "/products?q=slim" },
];

const menuPdfHref = "/downloads/Final-Menu.pdf";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileCategoryOpen, setMobileCategoryOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [items, setItems] = useState<CartItem[]>([]);
  const categoryRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const syncCart = () => setItems(getStoredCart());

    syncCart();
    window.addEventListener(CART_UPDATED_EVENT, syncCart);

    return () => window.removeEventListener(CART_UPDATED_EVENT, syncCart);
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      return;
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  // Close category dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
        setCategoryOpen(false);
      }
    }
    if (categoryOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [categoryOpen]);

  const cartCount = useMemo(() => getCartCount(items), [items]);
  const subtotal = useMemo(() => getCartSubtotal(items), [items]);

  const closeMenu = () => {
    setMenuOpen(false);
    setMobileCategoryOpen(false);
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmed = query.trim();
    router.push(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : "/products");
    setSearchOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white shadow-[0_2px_20px_rgba(0,0,0,0.07)]">
        <div className="site-container">
          <div className="flex h-16 items-center gap-3 lg:gap-4">
            <div className="flex items-center gap-2 xl:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4E8DA] bg-[#FFFDF7] text-[#1B4332]"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>

            <Link href="/" className="flex min-w-0 items-center gap-2 whitespace-nowrap">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#1B4332] to-[#40916C] text-xl text-white">
                BK
              </div>
              <div className="min-w-0 leading-tight">
                <span className="block truncate font-serif text-[15px] font-semibold tracking-[0.3px] text-[#1B4332] lg:text-[17px]">
                  Bhagi&apos;s Kitchen
                </span>
                <span className="block truncate text-[9px] uppercase tracking-[0.16em] text-[#7A9580]">
                  Homestyle Food & Care
                </span>
              </div>
            </Link>

            <nav className="hidden flex-1 items-center xl:flex">
              <ul className="flex flex-1 items-center gap-1 text-xs font-semibold text-[#1A2614]">
                {navLinks.map((item) => (
                  <li key={item.label} className="relative" ref={item.items ? categoryRef : undefined}>
                    {item.items ? (
                      <div className="inline-flex h-9 items-center rounded-md">
                        <button
                          type="button"
                          onClick={() => setCategoryOpen((open) => !open)}
                          className={`flex h-9 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition hover:bg-[#D8F3DC] hover:text-[#1B4332] ${categoryOpen ? "bg-[#D8F3DC] text-[#1B4332]" : ""
                            }`}
                          aria-expanded={categoryOpen}
                          aria-haspopup="true"
                        >
                          <span>{item.label}</span>
                          <ChevronDown
                            className={`h-3 w-3 text-[#7A9580] transition-transform duration-200 ${categoryOpen ? "rotate-180" : ""
                              }`}
                          />
                        </button>

                        {categoryOpen && (
                          <div className="absolute left-0 top-full z-30 mt-1 w-56 rounded-xl border border-[#D4E8DA] bg-white p-1 text-xs text-[#3D5240] shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
                            {item.items.map((child) => (
                              <Link
                                key={child}
                                href={"/products?q=" + encodeURIComponent(child)}
                                onClick={() => setCategoryOpen(false)}
                                className="block w-full rounded-md px-3 py-2 text-left hover:bg-[#F0FAF3] hover:text-[#1B4332]"
                              >
                                {child}
                              </Link>
                            ))}
                          </div>
                        )}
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

            <div className="ml-auto hidden items-center gap-2 xl:flex">
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center rounded-full border border-[#D4E8DA] bg-[#F9F5ED] px-3 py-1.5 text-xs text-[#7A9580]"
              >
                <Search className="mr-1.5 h-3.5 w-3.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search products..."
                  className="w-36 border-none bg-transparent text-[11px] text-[#1A2614] outline-none placeholder:text-[#7A9580]"
                />
                <button
                  type="submit"
                  className="ml-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#2D6A4F]"
                >
                  Go
                </button>
              </form>

              <a
                href={menuPdfHref}
                download
                className="inline-flex items-center gap-1 rounded-full border-2 border-[#D4E8DA] px-3 py-1.5 text-[11px] font-bold text-[#1B4332]"
              >
                <Download className="h-3.5 w-3.5" />
                Download Menu
              </a>

              {pathname !== "/checkout" && (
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
              )}
            </div>

            <div className="ml-auto flex items-center gap-2 xl:hidden">
              <Link
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  setSearchOpen((open) => !open);
                }}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4E8DA] bg-[#F9F5ED] text-[#1B4332]"
                aria-label="Search products"
              >
                <Search className="h-4 w-4" />
              </Link>

              <a
                href={menuPdfHref}
                download
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4E8DA] bg-white text-[#1B4332] sm:inline-flex"
                aria-label="Download menu"
              >
                <Download className="h-4 w-4" />
              </a>

              {pathname !== "/checkout" && (
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  className="relative inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#1B4332] px-3 py-1.5 text-[11px] font-bold text-white"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>Cart</span>
                  <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#E07B00] px-1 text-[9px] font-extrabold text-white">
                    {cartCount}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {searchOpen ? (
        <div className="border-b border-[#EEF4EF] bg-white xl:hidden">
          <div className="site-container py-3">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 rounded-2xl border border-[#D4E8DA] bg-[#F9F5ED] px-3 py-2"
            >
              <Search className="h-4 w-4 shrink-0 text-[#1B4332]" />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products..."
                className="min-w-0 flex-1 border-none bg-transparent text-sm text-[#1A2614] outline-none placeholder:text-[#7A9580]"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#1B4332] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white"
              >
                Go
              </button>
            </form>
          </div>
        </div>
      ) : null}

      <div
        className={`fixed inset-0 z-50 bg-black/35 transition-opacity xl:hidden ${menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
          }`}
        onClick={closeMenu}
      />

      <aside
        className={`fixed left-0 top-0 z-[60] flex h-full w-[22rem] max-w-[88vw] flex-col bg-white shadow-2xl transition-transform duration-300 xl:hidden ${menuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        <div className="flex items-center justify-between border-b border-[#EEF4EF] px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#1B4332] to-[#40916C] text-xl text-white">
              BK
            </div>
            <div className="leading-tight">
              <span className="block font-serif text-[16px] font-semibold text-[#1B4332]">
                Bhagi&apos;s Kitchen
              </span>
              <span className="text-[9px] uppercase tracking-[0.16em] text-[#7A9580]">
                Homestyle Food & Care
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={closeMenu}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#D4E8DA] text-[#1B4332]"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-2">
            {navLinks.map((item) =>
              item.items ? (
                <div key={item.label} className="rounded-2xl border border-[#E6EFE8] bg-[#FFFDF7]">
                  <button
                    type="button"
                    onClick={() => setMobileCategoryOpen((open) => !open)}
                    className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold text-[#1A2614]"
                  >
                    <span>{item.label}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#1B4332] transition-transform ${mobileCategoryOpen ? "rotate-180" : ""
                        }`}
                    />
                  </button>

                  {mobileCategoryOpen ? (
                    <div className="border-t border-[#E6EFE8] px-2 py-2">
                      {item.items.map((child) => (
                        <Link
                          key={child}
                          href={"/products?q=" + encodeURIComponent(child)}
                          onClick={closeMenu}
                          className="block rounded-xl px-3 py-2 text-sm text-[#35533B] hover:bg-[#F0FAF3] hover:text-[#1B4332]"
                        >
                          {child}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : (
                <Link
                  key={item.label}
                  href={item.href ?? "/products"}
                  onClick={closeMenu}
                  className="block rounded-2xl border border-[#E6EFE8] bg-[#FFFDF7] px-4 py-3 text-sm font-semibold text-[#1A2614] hover:border-[#74C69D] hover:text-[#1B4332]"
                >
                  {item.label}
                </Link>
              ),
            )}
          </div>

          <div className="mt-6 space-y-3 border-t border-[#EEF4EF] pt-5">
            <a
              href={menuPdfHref}
              download
              onClick={closeMenu}
              className="flex items-center gap-3 rounded-2xl border border-[#E6EFE8] bg-[#FFFDF7] px-4 py-3 text-sm font-semibold text-[#1A2614]"
            >
              <Download className="h-4 w-4 text-[#1B4332]" />
              Download Menu
            </a>
          </div>
        </div>
      </aside>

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
