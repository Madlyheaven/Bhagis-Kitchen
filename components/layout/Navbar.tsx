"use client";

import Link from "next/link";
import { useCart } from "@/components/store/CartProvider";
import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ChevronDown,
  Download,
  Menu,
  Search,
  ShoppingBag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { CartDrawer } from "../store/CartDrawer";
import { useAppMode } from "@/lib/app-mode";
import { useFoodCart } from "@/lib/food/cart";
import { StoreSwitch } from "./StoreSwitch";

import { SHOW_HAIR_OILS, SHOW_NON_VEG_PICKLES } from "@/lib/feature-flags";

const ALL_CATEGORY_ITEMS = [
  { label: "Sugar Free", flag: true },
  { label: "Dry Fruit Snacks", flag: true },
  { label: "Chocolates", flag: true },
  { label: "Non Veg Pickles", flag: SHOW_NON_VEG_PICKLES },
  { label: "Hair Oils", flag: SHOW_HAIR_OILS },
];

const storeNavLinks = [
  { label: "All Products", href: "/products" },
  { label: "Chocolates", href: "/products?q=Chocolates" },
  ...(SHOW_NON_VEG_PICKLES
    ? [{ label: "Non Veg Pickles", href: "/products?q=Non%20Veg%20Pickles" }]
    : []),
  { label: "Kids Special", href: "/products?q=kids" },
  {
    label: "Shop by Category",
    href: "/products",
    items: ALL_CATEGORY_ITEMS.filter((i) => i.flag).map((i) => i.label),
  },
  // { label: "Skin Care", href: "/products?q=Skin%20Care" },
];

const foodNavLinks = [
  { label: "All Items", href: "/food/all" },
  { label: "Starters & Fry Items", href: "/food/category/starters-fry-items" },
  { label: "Pulavs", href: "/food/category/pulavs" },
  { label: "Curries & Gravies", href: "/food/category/curries-gravies" },
  { label: "Combos", href: "/food/category/combos" },
];

export function Navbar({ preview = false }: { preview?: boolean }) {
  const router = useRouter();
  const currentPathname = usePathname();
  const pathname = preview ? "/" : currentPathname;
  const { isRedZone } = useAppMode();
  const {
    items,
    cartCount,
    subtotal,
    isCartOpen,
    isHydrated,
    cartShakeTick,
    openCart,
    closeCart,
    removeItem,
    updateQuantity,
  } = useCart();

  // ── Cart-icon shake: fires every time an item is added ───────────────────
  const [isCartShaking, setIsCartShaking] = useState(false);
  const shakeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (cartShakeTick === 0) return; // skip initial mount
    const startTimeout = setTimeout(() => {
      setIsCartShaking(true);
      if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
      shakeTimeoutRef.current = setTimeout(() => setIsCartShaking(false), 600);
    }, 0);
    return () => {
      clearTimeout(startTimeout);
      if (shakeTimeoutRef.current) clearTimeout(shakeTimeoutRef.current);
    };
  }, [cartShakeTick]);
  const { totalCount: foodCartCount } = useFoodCart();

  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileCategoryOpen, setMobileCategoryOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const categoryRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        categoryRef.current &&
        !categoryRef.current.contains(event.target as Node)
      ) {
        setCategoryOpen(false);
      }
    }
    if (categoryOpen)
      document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [categoryOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    setMobileCategoryOpen(false);
  };

  const handleStoreSwitch = () => {
    setMenuOpen(false);
    setMobileCategoryOpen(false);
    setCategoryOpen(false);
    setSearchOpen(false);
    closeCart();
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    if (isRedZone && pathname === "/") {
      window.dispatchEvent(
        new CustomEvent("foodzone-search", { detail: trimmed }),
      );
      window.scrollTo({ top: 400, behavior: "smooth" });
    } else {
      router.push(`/products?q=${encodeURIComponent(trimmed)}`);
    }
    setSearchOpen(false);
  };
  // ── Theme tokens ──────────────────────────────────────────────────────────
  // Green (store) theme
  const g = {
    headerBg: "bg-white",
    headerShadow: "shadow-[0_2px_20px_rgba(0,0,0,0.07)]",
    logoBg: "from-[#1B4332] to-[#40916C]",
    logoText: "text-[#1B4332]",
    logoSub: "text-[#7A9580]",
    menuBtn: "border-[#D4E8DA] bg-[#F9F5ED] text-[#1B4332]",
    navText: "text-[#1A2614]",
    navHover: "hover:bg-[#D8F3DC] hover:text-[#1B4332]",
    navActive: "bg-[#D8F3DC] text-[#1B4332]",
    chevron: "text-[#7A9580]",
    dropdownBg: "border-[#D4E8DA] bg-white text-[#3D5240]",
    dropdownHover: "hover:bg-[#F0FAF3] hover:text-[#1B4332]",
    searchBorder: "border-[#D4E8DA] bg-[#F9F5ED] text-[#7A9580]",
    searchInput: "text-[#1A2614] placeholder:text-[#7A9580]",
    searchGo: "text-[#2D6A4F]",
    searchIcon: "text-[#1B4332]",
    downloadBtn: "border-[#D4E8DA] text-[#1B4332]",
    cartBtn: "bg-[#1B4332]",
    cartBadge: "bg-[#E07B00]",
    // mobile drawer
    drawerBg: "bg-white",
    drawerBorder: "border-[#EEF4EF]",
    drawerItemBg: "border-[#E6EFE8] bg-[#F9F5ED]",
    drawerItemText: "text-[#1A2614]",
    drawerItemHover: "hover:border-[#74C69D] hover:text-[#1B4332]",
    drawerSubText: "text-[#35533B]",
    drawerSubHover: "hover:bg-[#F0FAF3] hover:text-[#1B4332]",
    drawerCloseBtn: "border-[#D4E8DA] text-[#1B4332]",
    searchBarBg: "border-[#D4E8DA] bg-[#F9F5ED]",
    searchBarInput: "text-[#1A2614] placeholder:text-[#7A9580]",
    searchBarBtn: "bg-[#1B4332]",
    mobileSearchIcon: "border-[#D4E8DA] bg-[#F9F5ED] text-[#1B4332]",
    mobileDownloadIcon: "border-[#D4E8DA] bg-white text-[#1B4332]",
    overlay: "bg-black/35",
  };

  // Ready-to-eat theme
  const r = {
    headerBg: "border-b border-[#E9E9EB] bg-white",
    headerShadow: "shadow-[0_3px_18px_rgba(28,28,28,0.07)]",
    logoBg: "from-[#E23744] to-[#FF9800]",
    logoText: "text-[#1C1C1C]",
    logoSub: "text-[#E23744]",
    menuBtn: "border-[#E9E9EB] bg-[#F8F8F8] text-[#1C1C1C]",
    navText: "text-[#696969]",
    navHover: "hover:bg-[#FFF1F2] hover:text-[#E23744]",
    navActive: "bg-[#FFF1F2] text-[#E23744]",
    chevron: "text-[#9A9A9A]",
    dropdownBg: "border-[#E9E9EB] bg-white text-[#1C1C1C]",
    dropdownHover: "hover:bg-[#FFF1F2] hover:text-[#E23744]",
    searchBorder: "border-[#E9E9EB] bg-[#F8F8F8] text-[#9A9A9A]",
    searchInput: "text-[#1C1C1C] placeholder:text-[#9A9A9A]",
    searchGo: "text-[#E23744]",
    searchIcon: "text-[#E23744]",
    downloadBtn: "border-[#E23744] text-[#E23744]",
    cartBtn: "bg-[#E23744]",
    cartBadge: "bg-[#FFB300]",
    // mobile drawer
    drawerBg: "bg-white",
    drawerBorder: "border-[#E9E9EB]",
    drawerItemBg: "border-[#E9E9EB] bg-[#F8F8F8]",
    drawerItemText: "text-[#1C1C1C]",
    drawerItemHover: "hover:border-[#E23744] hover:text-[#E23744]",
    drawerSubText: "text-[#696969]",
    drawerSubHover: "hover:bg-[#FFF1F2] hover:text-[#E23744]",
    drawerCloseBtn: "border-[#E9E9EB] text-[#1C1C1C]",
    searchBarBg: "border-[#E9E9EB] bg-[#F8F8F8]",
    searchBarInput: "text-[#1C1C1C] placeholder:text-[#9A9A9A]",
    searchBarBtn: "bg-[#E23744]",
    mobileSearchIcon: "border-[#E9E9EB] bg-[#F8F8F8] text-[#E23744]",
    mobileDownloadIcon: "border-[#E9E9EB] bg-white text-[#E23744]",
    overlay: "bg-black/35",
  };

  const t = isRedZone ? r : g;
  const hideCart =
    pathname === "/checkout" ||
    pathname === "/order-confirmation" ||
    pathname === "/food/checkout";
  const menuPdfHref = isRedZone
    ? "/downloads/Pulavs-and-Curries.pdf"
    : "/downloads/Ghee-Sweets-Chocolates.pdf";

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-colors duration-300 ${t.headerBg} ${t.headerShadow}`}
      >
        <div className="site-container">
          <div className="flex h-16 items-center gap-3 lg:gap-4">
            {/* Mobile hamburger */}
            <div className="flex items-center gap-2 xl:hidden">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${t.menuBtn}`}
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>

            {/* Logo */}
            <Link
              href="/"
              className="flex min-w-0 items-center gap-2 whitespace-nowrap"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${t.logoBg} text-xl text-white transition-all duration-300`}
              >
                {isRedZone ? "🍜" : "BK"}
              </div>
              <div className="min-w-0 leading-tight">
                <span
                  className={`block truncate font-serif text-[15px] font-semibold tracking-[0.3px] transition-colors duration-300 lg:text-[17px] ${t.logoText}`}
                >
                  Bhagi&apos;s Kitchen
                </span>
                <span
                  className={`block truncate text-[9px] uppercase tracking-[0.16em] transition-colors duration-300 ${t.logoSub}`}
                >
                  {isRedZone
                    ? "Ready to Eat · Order Now"
                    : "Shelf Collection · Shop Now"}
                </span>
              </div>
            </Link>

            {/* Desktop nav */}
            <nav className="hidden flex-1 items-center xl:flex">
              <ul
                className={`flex flex-1 items-center gap-1 text-xs font-semibold ${t.navText}`}
              >
                {isRedZone
                  ? // Food zone: category page links (work from any page)
                    foodNavLinks.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          className={`inline-flex h-9 items-center rounded-md px-2.5 text-xs font-semibold transition ${t.navHover} ${
                            pathname === item.href ? t.navActive : ""
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))
                  : storeNavLinks.map((item) => (
                      <li
                        key={item.label}
                        className="relative"
                        ref={item.items ? categoryRef : undefined}
                      >
                        {item.items ? (
                          <div className="inline-flex h-9 items-center rounded-md">
                            <button
                              type="button"
                              onClick={() => setCategoryOpen((open) => !open)}
                              className={`flex h-9 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition ${t.navHover} ${categoryOpen ? t.navActive : ""}`}
                              aria-expanded={categoryOpen}
                              aria-haspopup="true"
                            >
                              <span>{item.label}</span>
                              <ChevronDown
                                className={`h-3 w-3 transition-transform duration-200 ${t.chevron} ${categoryOpen ? "rotate-180" : ""}`}
                              />
                            </button>
                            {categoryOpen && (
                              <div
                                className={`absolute left-0 top-full z-30 mt-1 w-56 rounded-xl border p-1 text-xs shadow-xl animate-in fade-in slide-in-from-top-1 duration-150 ${t.dropdownBg}`}
                              >
                                {item.items.map((child) => (
                                  <Link
                                    key={child}
                                    href={
                                      "/products?q=" + encodeURIComponent(child)
                                    }
                                    onClick={() => setCategoryOpen(false)}
                                    className={`block w-full rounded-md px-3 py-2 text-left ${t.dropdownHover}`}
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
                            className={`inline-flex h-9 items-center rounded-md px-2.5 text-xs font-semibold transition ${t.navHover}`}
                          >
                            {item.label}
                          </Link>
                        )}
                      </li>
                    ))}
              </ul>
            </nav>

            {/* Desktop right actions */}
            <div className="ml-auto hidden items-center gap-4 xl:flex">
              {/* Search */}
              <form
                onSubmit={handleSearchSubmit}
                className={`flex items-center rounded-full border px-3 py-1.5 text-xs transition-colors ${t.searchBorder}`}
              >
                <Search className="mr-1.5 h-3.5 w-3.5" />
                <input
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search products..."
                  className={`w-32 border-none bg-transparent text-[11px] outline-none ${t.searchInput}`}
                />
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className={`ml-2 text-[10px] font-bold uppercase tracking-[0.14em] transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${t.searchGo}`}
                >
                  Go
                </button>
              </form>

              <a
                href={menuPdfHref}
                download
                className={`inline-flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-[11px] font-bold transition-colors ${t.downloadBtn}`}
              >
                <Download className="h-3.5 w-3.5" />
                Download Menu
              </a>

              {/* Cart button — food zone shows food cart count */}
              {isRedZone ? (
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent("foodzone-open-cart"))
                  }
                  className={`${hideCart ? "hidden" : "inline-flex"} relative items-center gap-1 rounded-full bg-[#E23744] px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#C62835]`}
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" />
                  <span>Cart</span>
                  {foodCartCount > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FFB300] px-1 text-[9px] font-extrabold text-[#1C1C1C]">
                      {foodCartCount}
                    </span>
                  )}
                </button>
              ) : (
                !hideCart && (
                  <button
                    type="button"
                    onClick={() => openCart()}
                    className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white transition-colors ${t.cartBtn}`}
                  >
                    <ShoppingBag
                      className={`h-3.5 w-3.5 transition-transform ${
                        isCartShaking ? "animate-cart-shake" : ""
                      }`}
                    />
                    <span>Cart</span>
                    {isHydrated && cartCount > 0 && (
                      <span
                        className={`absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white ${t.cartBadge}`}
                      >
                        {cartCount}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>

            {/* Mobile right actions */}
            <div className="ml-auto flex items-center gap-2 xl:hidden">
              <Link
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  setSearchOpen((open) => !open);
                }}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${t.mobileSearchIcon}`}
                aria-label="Search products"
              >
                <Search className="h-4 w-4" />
              </Link>

              <a
                href={menuPdfHref}
                download
                className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors sm:inline-flex ${t.mobileDownloadIcon}`}
                aria-label="Download menu"
              >
                <Download className="h-4 w-4" />
              </a>

              {isRedZone ? (
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent("foodzone-open-cart"))
                  }
                  className={`${hideCart ? "hidden" : "inline-flex"} relative h-9 shrink-0 items-center gap-1 rounded-full bg-[#E23744] px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-[#C62835]`}
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" />
                  <span>Cart</span>
                  <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#FFB300] px-1 text-[9px] font-extrabold text-[#1C1C1C]">
                    {foodCartCount}
                  </span>
                </button>
              ) : (
                !hideCart && (
                  <button
                    type="button"
                    onClick={() => openCart()}
                    className={`relative inline-flex h-9 shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white transition-colors ${t.cartBtn}`}
                  >
                    <ShoppingBag
                      className={`h-3.5 w-3.5 transition-transform ${
                        isCartShaking ? "animate-cart-shake" : ""
                      }`}
                    />
                    <span>Cart</span>
                    {isHydrated && cartCount > 0 && (
                      <span
                        className={`absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[9px] font-extrabold text-white ${t.cartBadge}`}
                      >
                        {cartCount}
                      </span>
                    )}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile search bar */}
      {searchOpen && (
        <div className={`border-b xl:hidden ${t.drawerBg} ${t.drawerBorder}`}>
          <div className="site-container py-3">
            <form
              onSubmit={handleSearchSubmit}
              className={`flex items-center gap-2 rounded-2xl border px-3 py-2 ${t.searchBarBg}`}
            >
              <Search className={`h-4 w-4 shrink-0 ${t.searchIcon}`} />
              <input
                type="text"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products..."
                className={`min-w-0 flex-1 border-none bg-transparent text-sm outline-none ${t.searchBarInput}`}
              />
              <button
                type="submit"
                disabled={!query.trim()}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-white disabled:opacity-50 disabled:cursor-not-allowed ${t.searchBarBtn}`}
              >
                Go
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile menu overlay */}
      <div
        className={`fixed inset-0 z-50 transition-opacity xl:hidden ${t.overlay} ${menuOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={closeMenu}
      />

      {/* Mobile drawer */}
      <aside
        className={`fixed left-0 top-0 z-[60] flex h-full w-[22rem] max-w-[88vw] flex-col shadow-2xl transition-transform duration-300 xl:hidden ${t.drawerBg} ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${t.drawerBorder}`}
        >
          <div className="flex items-center gap-2">
            <div
              className={`flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${t.logoBg} text-xl text-white`}
            >
              {isRedZone ? "🍜" : "BK"}
            </div>
            <div className="leading-tight">
              <span
                className={`block font-serif text-[16px] font-semibold ${t.logoText}`}
              >
                Bhagi&apos;s Kitchen
              </span>
              <span
                className={`text-[9px] uppercase tracking-[0.16em] ${t.logoSub}`}
              >
                {isRedZone
                  ? "Ready to Eat · Order Now"
                  : "Shelf Collection · Shop Now"}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={closeMenu}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border ${t.drawerCloseBtn}`}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-2">
            {isRedZone
              ? // Food zone: category page links (work from any page)
                foodNavLinks.map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={closeMenu}
                    className={`block rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${t.drawerItemBg} ${t.drawerItemText} ${t.drawerItemHover}`}
                  >
                    {item.label}
                  </Link>
                ))
              : storeNavLinks.map((item) =>
                  item.items ? (
                    <div
                      key={item.label}
                      className={`rounded-2xl border ${t.drawerItemBg}`}
                    >
                      <button
                        type="button"
                        onClick={() => setMobileCategoryOpen((open) => !open)}
                        className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold ${t.drawerItemText}`}
                      >
                        <span>{item.label}</span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${t.logoText} ${mobileCategoryOpen ? "rotate-180" : ""}`}
                        />
                      </button>
                      {mobileCategoryOpen && (
                        <div className={`border-t px-2 py-2 ${t.drawerBorder}`}>
                          {item.items.map((child) => (
                            <Link
                              key={child}
                              href={"/products?q=" + encodeURIComponent(child)}
                              onClick={closeMenu}
                              className={`block rounded-xl px-3 py-2 text-sm transition-colors ${t.drawerSubText} ${t.drawerSubHover}`}
                            >
                              {child}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      key={item.label}
                      href={item.href ?? "/products"}
                      onClick={closeMenu}
                      className={`block rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${t.drawerItemBg} ${t.drawerItemText} ${t.drawerItemHover}`}
                    >
                      {item.label}
                    </Link>
                  ),
                )}
          </div>

          <div className={`mt-6 space-y-3 border-t pt-5 ${t.drawerBorder}`}>
            <a
              href={menuPdfHref}
              download
              onClick={closeMenu}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors ${t.drawerItemBg} ${t.drawerItemText}`}
            >
              <Download className={`h-4 w-4 ${t.logoText}`} />
              Download Menu
            </a>
          </div>
        </div>
      </aside>

      {!preview && (
        <CartDrawer
          open={!hideCart && isCartOpen}
          onOpenChange={(open) => (open ? openCart() : closeCart())}
          items={items}
          subtotal={subtotal}
          onRemoveItem={removeItem}
          onUpdateQuantity={updateQuantity}
        />
      )}
    </>
  );
}
