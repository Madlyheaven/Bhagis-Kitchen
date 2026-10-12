"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Gift,
  Package,
  PackageCheck,
  Phone,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UtensilsCrossed,
  WalletCards,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { formatIndianAmount } from "@/lib/formatters/currency";
import { useAppMode } from "@/lib/app-mode";
import { getCustomerOrderAccess } from "@/lib/my-orders-storage";
import { PirateRewardTrail } from "@/features/rewards/components/PirateRewardTrail";
import type {
  CustomerOrder,
  MyOrdersResponse,
  OrderStore,
} from "@/features/my-orders/types";

type OrderFilter = "all" | OrderStore;

const ORDERS_PER_PAGE = 5;

const whatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const supportUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I need help accessing My Orders.")}`;

const STORE_STYLES = {
  shelf: {
    name: "Shelf Orders",
    icon: ShoppingBag,
    accent: "#1B4332",
    soft: "#EDF8F0",
    border: "#CFE5D6",
    gradient: "from-[#123A2A] via-[#1F684A] to-[#55A876]",
  },
  food: {
    name: "Pulav Orders",
    icon: UtensilsCrossed,
    accent: "#E23744",
    soft: "#FFF1F2",
    border: "#F5CFD3",
    gradient: "from-[#A9182C] via-[#E23744] to-[#FF9A26]",
  },
} as const;

const PAGE_THEMES = {
  shelf: {
    page: "bg-[#FBFAF5] text-[#17201A]",
    hero: "border-[#DEE7DF] bg-white",
    glowLeft: "bg-[#D8F3DC]/70",
    glowRight: "bg-[#F5E8C8]/55",
    divider: "via-[#D9E6DC]",
    badgeIcon: "text-[#2F7C55]",
    titleGradient: "from-[#143C2A] via-[#2F7C55] to-[#B47A12]",
    formShadow: "shadow-[0_20px_65px_rgba(30,63,43,0.14)]",
    inputFocus: "focus-within:border-[#6BA982] focus-within:ring-[#D8F3DC]/60",
    phoneIcon: "text-[#3B7656]",
    validCount: "text-emerald-600",
    button:
      "from-[#123A2A] via-[#1F684A] to-[#40916C] shadow-[#1B6845]/25 hover:shadow-[#1B6845]/35",
    noteIcon: "text-[#35825B]",
    activeFilter: "border-[#1B4332] bg-[#1B4332] text-white",
    stepIcon: "bg-[#EFF7F1] text-[#2F7C55]",
    emptyIcon: "bg-[#EFF7F1] text-[#2F7C55]",
    eyebrow: "Shelf Collection order book",
  },
  food: {
    page: "bg-[#FFF9F7] text-[#261718]",
    hero: "border-[#F4DCDD] bg-[#FFFDFC]",
    glowLeft: "bg-[#FFD7DA]/75",
    glowRight: "bg-[#FFE2C2]/65",
    divider: "via-[#F2D7D5]",
    badgeIcon: "text-[#E23744]",
    titleGradient: "from-[#9F1E2B] via-[#E23744] to-[#F68B1F]",
    formShadow: "shadow-[0_20px_65px_rgba(226,55,68,0.14)]",
    inputFocus: "focus-within:border-[#F06570] focus-within:ring-[#FFF1F2]",
    phoneIcon: "text-[#E23744]",
    validCount: "text-[#E23744]",
    button:
      "from-[#B51E2D] via-[#E23744] to-[#FF7043] shadow-[#E23744]/25 hover:shadow-[#E23744]/35",
    noteIcon: "text-[#E23744]",
    activeFilter: "border-[#E23744] bg-[#E23744] text-white",
    stepIcon: "bg-[#FFF1F2] text-[#E23744]",
    emptyIcon: "bg-[#FFF1F2] text-[#E23744]",
    eyebrow: "Pulavs & Curries order book",
  },
} as const;

function formatDate(timestamp: number, includeTime = false): string {
  return new Date(timestamp * 1000).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime
      ? { hour: "2-digit", minute: "2-digit", hour12: true }
      : {}),
  });
}

function titleCase(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function toBackgroundImage(url: string): string {
  return `url(${JSON.stringify(url)})`;
}

function statusClasses(status: string): string {
  const normalized = status.toLowerCase();
  if (["done", "delivered", "completed"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["cancelled", "refunded", "failed"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (["dispatched", "shipped", "processing"].includes(normalized)) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  return "border-amber-200 bg-amber-50 text-amber-700";
}

function OrderCard({
  order,
  onOpen,
}: {
  order: CustomerOrder;
  onOpen: (order: CustomerOrder) => void;
}) {
  const style = STORE_STYLES[order.store];
  const StoreIcon = style.icon;
  const visibleItems = order.items.slice(0, 1);
  const remainingItems = Math.max(0, order.items.length - visibleItems.length);

  return (
    <motion.button
      layout
      type="button"
      onClick={() => onOpen(order)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985, y: 1 }}
      transition={{ duration: 0.24 }}
      className="group overflow-hidden rounded-[20px] border bg-white text-left shadow-[0_8px_28px_rgba(26,38,20,0.065)] transition-shadow hover:shadow-[0_14px_38px_rgba(26,38,20,0.12)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-black/10"
      style={{ borderColor: style.border }}
      aria-label={`View complete details for ${order.orderNumber}`}
    >
      <div className={`h-1.5 bg-gradient-to-r ${style.gradient}`} />
      <div className="p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: style.soft, color: style.accent }}
            >
              <StoreIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p
                className="text-[8px] font-black uppercase tracking-[0.16em] sm:text-[9px]"
                style={{ color: style.accent }}
              >
                {style.name}
              </p>
              <h2 className="truncate font-serif text-base font-bold text-[#17201A] sm:text-lg">
                {order.orderNumber}
              </h2>
              <p className="truncate text-[10px] font-semibold text-[#7B887E]">
                Booked for {order.customerName}
              </p>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2 py-1 text-[8px] font-black uppercase tracking-wide sm:text-[9px] ${statusClasses(order.status)}`}
          >
            {titleCase(order.status)}
          </span>
        </div>

        <div className="mt-3 border-y border-dashed border-[#DFE5DF] py-2.5">
          {visibleItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3"
            >
              <p className="min-w-0 truncate text-xs font-semibold text-[#2C382F]">
                <span className="mr-1.5 text-[#8A968C]">{item.quantity}x</span>
                {item.name}
              </p>
              <span className="shrink-0 text-xs font-bold text-[#17201A]">
                Rs.{formatIndianAmount(item.totalPrice)}
              </span>
            </div>
          ))}
          {remainingItems > 0 ? (
            <p className="mt-1.5 truncate text-[10px] font-semibold text-[#7B887E]">
              +{remainingItems} more {remainingItems === 1 ? "item" : "items"}{" "}
              in this order
            </p>
          ) : null}
        </div>

        <div className="mt-3 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1 text-[10px] text-[#7B887E] sm:text-[11px]">
              <CalendarDays className="h-3 w-3" />
              {formatDate(order.placedAt)}
            </p>
            <p className="mt-0.5 truncate text-[9px] font-semibold text-[#9AA29B] sm:text-[10px]">
              {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
              {order.deliveryMode ? ` · ${order.deliveryMode}` : ""}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[8px] font-bold uppercase tracking-wider text-[#8A968C]">
              Total
            </p>
            <p
              className="font-serif text-lg font-black sm:text-xl"
              style={{ color: style.accent }}
            >
              Rs.{formatIndianAmount(order.orderTotal)}
            </p>
          </div>
        </div>

        <div
          className="mt-3 flex items-center justify-between rounded-lg px-3 py-2 text-[9px] font-black uppercase tracking-[0.11em] transition-transform group-hover:translate-x-0.5 sm:text-[10px]"
          style={{ backgroundColor: style.soft, color: style.accent }}
        >
          Complete details
          <ChevronRight className="h-3.5 w-3.5" />
        </div>
      </div>
    </motion.button>
  );
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <span className="text-[#738078]">{label}</span>
      <span className="max-w-[65%] text-right font-semibold text-[#202A23]">
        {value}
      </span>
    </div>
  );
}

function OrderDetailsModal({
  order,
  onClose,
}: {
  order: CustomerOrder;
  onClose: () => void;
}) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const style = STORE_STYLES[order.store];
  const StoreIcon = style.icon;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#0B1710]/70 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-details-title"
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="max-h-[94vh] w-full max-w-3xl overflow-hidden rounded-t-[30px] bg-[#FBFCFA] shadow-2xl sm:rounded-[30px]"
      >
        <div
          className={`relative overflow-hidden bg-gradient-to-r ${style.gradient} px-5 py-6 text-white sm:px-7`}
        >
          <div className="absolute -right-12 -top-16 h-44 w-44 rounded-full border border-white/20 bg-white/10" />
          <div className="relative flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25">
                <StoreIcon className="h-6 w-6" />
              </span>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/75">
                  {style.name}
                </p>
                <h2
                  id="order-details-title"
                  className="font-serif text-2xl font-bold sm:text-3xl"
                >
                  {order.orderNumber}
                </h2>
              </div>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 transition hover:bg-white/25"
              aria-label="Close order details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-white/15 px-3 py-1.5 font-bold ring-1 ring-white/20">
              {titleCase(order.status)}
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 font-semibold ring-1 ring-white/20">
              {formatDate(order.placedAt, true)}
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1.5 font-semibold ring-1 ring-white/20">
              Payment {titleCase(order.paymentStatus)}
            </span>
          </div>
        </div>

        <div className="max-h-[calc(94vh-180px)] overflow-y-auto px-5 py-6 sm:px-7">
          <div className="grid gap-5 md:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)]">
            <div className="space-y-5">
              <section className="rounded-2xl border border-[#DFE7E0] bg-white p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#202A23]">
                  <ReceiptText
                    className="h-5 w-5"
                    style={{ color: style.accent }}
                  />
                  Items ordered
                </h3>
                <div className="mt-3 divide-y divide-[#EDF0ED]">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex gap-3 py-3.5">
                      {item.imageUrl ? (
                        <span
                          role="img"
                          aria-label={item.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-[#E2E8E3] bg-cover bg-center"
                          style={{
                            backgroundImage: toBackgroundImage(item.imageUrl),
                          }}
                        />
                      ) : (
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                          style={{
                            backgroundColor: style.soft,
                            color: style.accent,
                          }}
                        >
                          {item.isReward ? (
                            <Gift className="h-5 w-5" />
                          ) : (
                            <Package className="h-5 w-5" />
                          )}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#202A23]">
                          {item.name}
                          {item.isReward ? (
                            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-black uppercase text-amber-700">
                              Reward
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-0.5 text-xs text-[#7B887E]">
                          Qty {item.quantity} · Rs.
                          {formatIndianAmount(item.unitPrice)} each
                        </p>
                        {item.detail ? (
                          <p className="mt-1 text-xs text-[#7B887E]">
                            {item.detail}
                          </p>
                        ) : null}
                      </div>
                      <p className="shrink-0 text-sm font-black text-[#202A23]">
                        {item.isReward
                          ? "FREE"
                          : `Rs.${formatIndianAmount(item.totalPrice)}`}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-[#DFE7E0] bg-white p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#202A23]">
                  <PackageCheck
                    className="h-5 w-5"
                    style={{ color: style.accent }}
                  />
                  Fulfilment details
                </h3>
                <div className="mt-3 divide-y divide-[#EDF0ED]">
                  <DetailRow label="Booked for" value={order.customerName} />
                  {order.deliveryMode ? (
                    <DetailRow label="Method" value={order.deliveryMode} />
                  ) : null}
                  {order.mealSlot ? (
                    <DetailRow
                      label="Meal slot"
                      value={titleCase(order.mealSlot)}
                    />
                  ) : null}
                  {order.estimatedDeliveryAt ? (
                    <DetailRow
                      label="Estimated delivery"
                      value={formatDate(order.estimatedDeliveryAt, true)}
                    />
                  ) : null}
                  {order.deliveredAt ? (
                    <DetailRow
                      label="Delivered on"
                      value={formatDate(order.deliveredAt, true)}
                    />
                  ) : null}
                </div>
              </section>
            </div>

            <section className="h-fit rounded-2xl border border-[#DFE7E0] bg-white p-5 md:sticky md:top-0">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#202A23]">
                <CreditCard
                  className="h-5 w-5"
                  style={{ color: style.accent }}
                />
                Payment summary
              </h3>
              <div className="mt-3 divide-y divide-[#EDF0ED]">
                <DetailRow
                  label="Item subtotal"
                  value={`Rs.${formatIndianAmount(order.subtotal)}`}
                />
                {order.discount > 0 ? (
                  <DetailRow
                    label={
                      order.couponCode
                        ? `Coupon (${order.couponCode})`
                        : "Discount"
                    }
                    value={
                      <span className="text-emerald-700">
                        -Rs.{formatIndianAmount(order.discount)}
                      </span>
                    }
                  />
                ) : null}
                <DetailRow
                  label="Delivery"
                  value={
                    order.deliveryFee === 0 ? (
                      <span className="text-emerald-700">FREE</span>
                    ) : (
                      `Rs.${formatIndianAmount(order.deliveryFee)}`
                    )
                  }
                />
                <DetailRow
                  label="Paid online"
                  value={`Rs.${formatIndianAmount(order.amountPaid)}`}
                />
                {order.amountDue > 0 ? (
                  <DetailRow
                    label="Due on delivery"
                    value={`Rs.${formatIndianAmount(order.amountDue)}`}
                  />
                ) : null}
              </div>
              <div
                className="mt-4 flex items-center justify-between rounded-2xl px-4 py-4"
                style={{ backgroundColor: style.soft, color: style.accent }}
              >
                <span className="text-xs font-black uppercase tracking-[0.14em]">
                  Order total
                </span>
                <span className="font-serif text-2xl font-black">
                  Rs.{formatIndianAmount(order.orderTotal)}
                </span>
              </div>
            </section>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

export function MyOrdersView() {
  const { isRedZone } = useAppMode();
  const currentStore: OrderStore = isRedZone ? "food" : "shelf";
  const pageTheme = isRedZone ? PAGE_THEMES.food : PAGE_THEMES.shelf;
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [summary, setSummary] = useState<MyOrdersResponse["summary"] | null>(
    null,
  );
  const [rewardWallet, setRewardWallet] = useState<
    MyOrdersResponse["rewardWallet"]
  >(null);
  const [showAllStores, setShowAllStores] = useState(false);
  const [allStoresFilter, setAllStoresFilter] = useState<OrderFilter>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ordersGridRef = useRef<HTMLDivElement>(null);
  const filter: OrderFilter = showAllStores ? allStoresFilter : currentStore;

  const filteredOrders = useMemo(
    () =>
      filter === "all"
        ? orders
        : orders.filter((order) => order.store === filter),
    [filter, orders],
  );
  const totalPages = Math.max(
    1,
    Math.ceil(filteredOrders.length / ORDERS_PER_PAGE),
  );
  const paginatedOrders = useMemo(() => {
    const startIndex = (currentPage - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(startIndex, startIndex + ORDERS_PER_PAGE);
  }, [currentPage, filteredOrders]);
  const firstVisibleOrder = (currentPage - 1) * ORDERS_PER_PAGE + 1;
  const lastVisibleOrder = Math.min(
    currentPage * ORDERS_PER_PAGE,
    filteredOrders.length,
  );
  const shelfCount = summary?.shelfOrders ?? 0;
  const foodCount = summary?.foodOrders ?? 0;
  const totalOrderCount = summary?.totalOrders ?? 0;
  const totalSpent = summary?.totalSpent ?? 0;
  const currentStoreCount =
    currentStore === "food" ? foodCount : shelfCount;
  const currentStoreSpent =
    currentStore === "food"
      ? (summary?.foodTotalSpent ?? 0)
      : (summary?.shelfTotalSpent ?? 0);
  const currentStoreName =
    currentStore === "food" ? "Pulavs & Curries" : "Shelf Collection";
  const currentStoreBrowseHref =
    currentStore === "food" ? "/food/all" : "/products";
  const currentStoreBrowseLabel =
    currentStore === "food"
      ? "Browse Pulavs & Curries"
      : "Shop Shelf Collection";
  const currentStoreIcon =
    currentStore === "food" ? UtensilsCrossed : ShoppingBag;
  const currentStoreGradient =
    currentStore === "food"
      ? "from-[#A9182C] via-[#E23744] to-[#FF7A32] shadow-[#E23744]/20"
      : "from-[#123A2A] via-[#28724F] to-[#6BBC86] shadow-[#1B6845]/20";
  const summaryTiles = showAllStores
    ? ([
        {
          key: "spent",
          label: "Total spent",
          value: `Rs.${formatIndianAmount(totalSpent)}`,
          note: "Both stores",
          icon: WalletCards,
          filter: "all",
          gradient: isRedZone
            ? "from-[#A9182C] via-[#E23744] to-[#FF7A32] shadow-[#E23744]/15"
            : "from-[#123A2A] via-[#1F684A] to-[#55A876] shadow-[#1B6845]/15",
        },
        {
          key: "all",
          label: "All orders",
          value: String(totalOrderCount),
          note: "Both stores",
          icon: PackageCheck,
          filter: "all",
          gradient:
            "from-[#6B4505] via-[#B8790A] to-[#F6C257] shadow-[#B8790A]/20",
        },
        {
          key: "shelf",
          label: "Shelf",
          value: String(shelfCount),
          note: "Paid orders",
          icon: ShoppingBag,
          filter: "shelf",
          gradient:
            "from-[#123A2A] via-[#28724F] to-[#6BBC86] shadow-[#1B6845]/20",
        },
        {
          key: "food",
          label: "Pulav",
          value: String(foodCount),
          note: "Paid orders",
          icon: UtensilsCrossed,
          filter: "food",
          gradient:
            "from-[#A9182C] via-[#E23744] to-[#FF7A32] shadow-[#E23744]/20",
        },
      ] as const)
    : ([
        {
          key: "spent",
          label: `${currentStore === "food" ? "Pulav" : "Shelf"} spent`,
          value: `Rs.${formatIndianAmount(currentStoreSpent)}`,
          note: "This store",
          icon: WalletCards,
          filter: currentStore,
          gradient: currentStoreGradient,
        },
        {
          key: currentStore,
          label: currentStore === "food" ? "Pulav orders" : "Shelf orders",
          value: String(currentStoreCount),
          note: "Paid orders",
          icon: currentStoreIcon,
          filter: currentStore,
          gradient: currentStoreGradient,
        },
      ] as const);

  const onPhoneChange = (value: string) => {
    setPhone(value.replace(/\D/g, "").slice(0, 10));
    if (hasSearched) {
      setOrders([]);
      setSummary(null);
      setRewardWallet(null);
      setHasSearched(false);
      setError(null);
      setShowAllStores(false);
      setAllStoresFilter("all");
      setCurrentPage(1);
    }
  };

  const changeFilter = (nextFilter: OrderFilter) => {
    setAllStoresFilter(nextFilter);
    setCurrentPage(1);
  };

  const toggleAllStores = () => {
    setShowAllStores((isEnabled) => !isEnabled);
    setAllStoresFilter("all");
    setCurrentPage(1);
  };

  const changePage = (nextPage: number) => {
    setCurrentPage(Math.min(Math.max(nextPage, 1), totalPages));
    ordersGridRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const findOrders = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (phone.length !== 10) {
      setError("Please enter all 10 digits of your mobile number.");
      return;
    }

    setIsLoading(true);
    try {
      const accessToken = getCustomerOrderAccess(phone);
      const response = await fetch("/api/my-orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({ phone }),
      });
      const result = (await response.json()) as MyOrdersResponse & {
        error?: string;
      };
      if (!response.ok) {
        throw new Error(result.error ?? "Could not load your orders.");
      }
      setOrders(result.orders);
      setSummary(result.summary);
      setRewardWallet(result.rewardWallet);
      setHasSearched(true);
      setShowAllStores(false);
      setAllStoresFilter("all");
      setCurrentPage(1);
    } catch (lookupError) {
      setOrders([]);
      setSummary(null);
      setRewardWallet(null);
      setHasSearched(true);
      setError(
        lookupError instanceof Error
          ? lookupError.message
          : "Could not load your orders. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main
      className={`min-h-screen overflow-hidden transition-colors duration-500 ${pageTheme.page}`}
    >
      <section
        className={`relative border-b transition-colors duration-500 ${pageTheme.hero}`}
      >
        <div className="absolute inset-0 overflow-hidden">
          <div
            className={`absolute -left-32 -top-40 h-96 w-96 rounded-full blur-3xl transition-colors duration-500 ${pageTheme.glowLeft}`}
          />
          <div
            className={`absolute -right-24 top-10 h-80 w-80 rounded-full blur-3xl transition-colors duration-500 ${pageTheme.glowRight}`}
          />
          <div
            className={`absolute left-1/2 top-0 h-full w-px bg-gradient-to-b from-transparent to-transparent ${pageTheme.divider}`}
          />
        </div>
        <div
          className={`site-container relative ${hasSearched ? "py-4 sm:py-5" : "py-7 sm:py-9 lg:py-10"}`}
        >
          <div className="grid items-center gap-5 lg:grid-cols-[minmax(300px,0.8fr)_minmax(520px,1.2fr)] lg:gap-10">
            <div className="text-center lg:text-left">
              <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[#DCE6DE] bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur lg:mx-0">
                <Sparkles className={`h-3.5 w-3.5 ${pageTheme.badgeIcon}`} />
                <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[#536057]">
                  {pageTheme.eyebrow}
                </span>
              </div>
              <h1 className="mt-3 font-serif text-3xl font-black tracking-tight text-[#16251A] sm:text-4xl">
                Your orders.{" "}
                <span
                  className={`bg-gradient-to-r bg-clip-text text-transparent ${pageTheme.titleGradient}`}
                >
                  One neat place.
                </span>
              </h1>
              <p className="mx-auto mt-2 max-w-xl text-xs leading-5 text-[#6D796F] sm:text-sm lg:mx-0">
                Enter the checkout mobile number to see your {currentStoreName}
                orders. You can optionally combine both stores after searching.
              </p>
            </div>

            <div>
              <form
                onSubmit={findOrders}
                className={`mx-auto max-w-2xl rounded-[20px] border border-white/80 bg-white/90 p-2 backdrop-blur sm:flex sm:items-center sm:gap-2 ${pageTheme.formShadow}`}
              >
                <div
                  className={`flex min-h-12 flex-1 items-center rounded-xl border border-[#DCE5DD] bg-[#F8F8F4] px-3 transition focus-within:ring-4 ${pageTheme.inputFocus}`}
                >
                  <Phone
                    className={`h-4 w-4 shrink-0 ${pageTheme.phoneIcon}`}
                  />
                  <span className="ml-2.5 border-r border-[#D6DED7] pr-2.5 text-xs font-bold text-[#4D5A50]">
                    +91
                  </span>
                  <input
                    value={phone}
                    onChange={(event) => onPhoneChange(event.target.value)}
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    placeholder="10 digit mobile number"
                    aria-label="Mobile number"
                    className="min-w-0 flex-1 bg-transparent px-2.5 text-sm font-semibold tracking-[0.08em] text-[#17201A] outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-[#9AA49C]"
                  />
                  {phone.length > 0 ? (
                    <span
                      className={`text-[10px] font-bold ${phone.length === 10 ? pageTheme.validCount : "text-[#A0A9A2]"}`}
                    >
                      {phone.length}/10
                    </span>
                  ) : null}
                </div>
                <motion.button
                  type="submit"
                  disabled={isLoading || phone.length !== 10}
                  whileTap={
                    isLoading || phone.length !== 10
                      ? undefined
                      : { scale: 0.96, y: 2 }
                  }
                  transition={{ type: "spring", stiffness: 520, damping: 28 }}
                  className={`mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-5 text-xs font-black text-white shadow-lg transition duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-xl active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 sm:mt-0 sm:w-auto ${pageTheme.button}`}
                >
                  {isLoading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  {isLoading ? "Finding..." : "Find My Orders"}
                </motion.button>
              </form>
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[10px] font-semibold text-[#839087]">
                <ShieldCheck className={`h-3 w-3 ${pageTheme.noteIcon}`} />
                Booking names and order details only. No address data will be
                shown to prevent privacy issues.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="site-container py-5 sm:py-7">
        {error ? (
          <div
            className={`mx-auto max-w-2xl rounded-[24px] border p-6 text-center shadow-sm ${pageTheme.hero}`}
          >
            <span
              className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${pageTheme.stepIcon}`}
            >
              <Package className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-serif text-xl font-bold text-[#2B302C]">
              Couldn&apos;t load your orders
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#6D796F]">
              {error}
            </p>
            <motion.a
              href={supportUrl}
              target="_blank"
              rel="noreferrer"
              whileTap={{ scale: 0.96, y: 1 }}
              className={`mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r px-5 py-2.5 text-xs font-black text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 ${pageTheme.button}`}
            >
              Get help on WhatsApp <ArrowRight className="h-4 w-4" />
            </motion.a>
          </div>
        ) : null}

        {hasSearched && !error ? (
          orders.length > 0 ? (
            <div>
              <div
                className={`rounded-[20px] border bg-white/85 p-3 shadow-[0_10px_34px_rgba(30,63,43,0.06)] backdrop-blur sm:p-4 ${pageTheme.hero}`}
              >
                <div className="grid items-center gap-3 lg:grid-cols-[minmax(240px,0.65fr)_minmax(560px,1.35fr)]">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#6F7C72]">
                      Your order history
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-black leading-tight text-[#17201A] sm:text-3xl">
                      Welcome back.
                    </h2>
                    <p className="mt-1 text-xs text-[#738078]">
                      Paid orders for +91 {phone.slice(0, 2)}******
                      {phone.slice(-2)}
                    </p>
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-3 rounded-xl border border-[#DDE5DF] bg-[#F8FAF8] px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-black text-[#26342B]">
                          Show all stores
                        </p>
                        <p className="truncate text-[9px] text-[#748078]">
                          {showAllStores
                            ? "Shelf and Pulav orders are combined"
                            : `Only ${currentStoreName} orders are shown`}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={showAllStores}
                        aria-label="Show orders from all stores"
                        onClick={toggleAllStores}
                        className="inline-flex h-11 w-14 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#40916C] focus-visible:ring-offset-2"
                      >
                        <span
                          aria-hidden="true"
                          className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-colors ${
                            showAllStores
                              ? "border-[#B8790A] bg-[#B8790A]"
                              : "border-[#C9D3CB] bg-[#E4E9E5]"
                          }`}
                        >
                          <span
                            className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                              showAllStores ? "translate-x-6" : "translate-x-1"
                            }`}
                          />
                        </span>
                      </button>
                    </div>

                    <div
                      role="group"
                      aria-label="Order history filters"
                      className={`grid gap-1.5 ${showAllStores ? "grid-cols-4" : "grid-cols-2"}`}
                    >
                    {summaryTiles.map(
                      ({
                        key,
                        label,
                        value,
                        note,
                        icon: SummaryIcon,
                        filter: tileFilter,
                        gradient,
                      }) => {
                        const isActive = key !== "spent" && filter === tileFilter;

                        return (
                          <motion.button
                            key={key}
                            type="button"
                            onClick={() => changeFilter(tileFilter)}
                            whileTap={{ scale: 0.94 }}
                            aria-pressed={isActive}
                            aria-label={
                              key === "spent"
                                ? `${label}: ${value}. Show ${showAllStores ? "all" : currentStoreName} orders`
                                : `Show ${label.toLowerCase()}`
                            }
                            className={`relative flex h-16 min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br px-1.5 py-2 text-center text-white shadow-md transition hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17201A] focus-visible:ring-offset-2 ${gradient} ${isActive ? "ring-2 ring-[#17201A]/55 ring-offset-1" : ""}`}
                          >
                            <SummaryIcon className="absolute -right-1 -top-1 h-8 w-8 opacity-10" />
                            <span className="block max-w-full truncate text-[6px] font-black uppercase tracking-[0.08em] text-white/75 sm:text-[8px]">
                              {label}
                            </span>
                            <span className="mt-0.5 block max-w-full truncate font-serif text-xs font-black leading-none sm:text-base">
                              {value}
                            </span>
                            <span className="mt-0.5 block max-w-full truncate text-[6px] font-semibold text-white/65 sm:text-[7px]">
                              {note}
                            </span>
                          </motion.button>
                        );
                      },
                    )}
                    </div>
                  </div>
                </div>
              </div>

              {rewardWallet && (showAllStores || currentStore === "food") ? (
                <div className="mt-4">
                  <PirateRewardTrail wallet={rewardWallet} />
                </div>
              ) : null}

              {filteredOrders.length > 0 ? (
                <>
                  <motion.div
                    ref={ordersGridRef}
                    layout
                    aria-live="polite"
                    className="mt-4 grid gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3"
                  >
                    <AnimatePresence mode="popLayout">
                      {paginatedOrders.map((order) => (
                        <OrderCard
                          key={order.id}
                          order={order}
                          onOpen={setSelectedOrder}
                        />
                      ))}
                    </AnimatePresence>
                  </motion.div>

                  {totalPages > 1 ? (
                    <nav
                      aria-label="Order history pagination"
                      className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#DFE7E0] bg-white px-3 py-2.5 shadow-sm sm:ml-auto sm:w-fit sm:min-w-[360px]"
                    >
                      <p className="text-[9px] font-semibold text-[#748078] sm:text-[10px]">
                        {firstVisibleOrder}-{lastVisibleOrder} of{" "}
                        {filteredOrders.length}
                      </p>
                      <div className="flex items-center gap-2">
                        <motion.button
                          type="button"
                          onClick={() => changePage(currentPage - 1)}
                          disabled={currentPage === 1}
                          whileTap={
                            currentPage === 1 ? undefined : { scale: 0.9 }
                          }
                          aria-label="Previous page"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5DD] text-[#405047] transition hover:bg-[#F4F7F4] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </motion.button>
                        <span className="min-w-16 text-center text-[10px] font-black text-[#334039]">
                          Page {currentPage} of {totalPages}
                        </span>
                        <motion.button
                          type="button"
                          onClick={() => changePage(currentPage + 1)}
                          disabled={currentPage === totalPages}
                          whileTap={
                            currentPage === totalPages
                              ? undefined
                              : { scale: 0.9 }
                          }
                          aria-label="Next page"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5DD] text-[#405047] transition hover:bg-[#F4F7F4] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </motion.button>
                      </div>
                    </nav>
                  ) : null}
                </>
              ) : (
                <div className="mt-4 rounded-[24px] border border-[#DDE6DF] bg-white px-5 py-9 text-center shadow-sm">
                  <span
                    className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full ${pageTheme.emptyIcon}`}
                  >
                    <Package className="h-6 w-6" />
                  </span>
                  <h2 className="mt-4 font-serif text-xl font-bold text-[#17201A]">
                    No {filter === "food" ? "Pulav" : "Shelf"} orders yet
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#738078]">
                    No paid orders from this store were found for the entered
                    number.
                  </p>
                  <button
                    type="button"
                    onClick={
                      showAllStores
                        ? () => changeFilter("all")
                        : toggleAllStores
                    }
                    className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full border border-[#D6DED7] bg-[#F7FAF8] px-5 text-xs font-black text-[#26342B] transition hover:bg-[#EEF4EF]"
                  >
                    {showAllStores
                      ? "Show all orders"
                      : "Show orders from both stores"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="mx-auto max-w-2xl rounded-[28px] border border-[#DDE6DF] bg-white px-6 py-12 text-center shadow-[0_15px_45px_rgba(30,63,43,0.07)]">
              <span
                className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${pageTheme.emptyIcon}`}
              >
                <Package className="h-7 w-7" />
              </span>
              <h2 className="mt-5 font-serif text-2xl font-bold text-[#17201A]">
                No Orders Found{" "}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#738078]">
                We could not find any paid {currentStoreName} orders associated
                with this number.
              </p>
              <Link
                href={currentStoreBrowseHref}
                className={`mt-6 inline-flex min-h-11 items-center justify-center rounded-full px-6 text-xs font-black text-white ${
                  currentStore === "food" ? "bg-[#E23744]" : "bg-[#1B4332]"
                }`}
              >
                {currentStoreBrowseLabel}
              </Link>
            </div>
          )
        ) : !error ? (
          <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-3">
            {[
              {
                icon: Phone,
                title: "Enter your number",
                text: "Use the same 10-digit number you entered at checkout.",
              },
              {
                icon: ShieldCheck,
                title: "Privacy-conscious",
                text: "Names and order summaries only—addresses, phone numbers and payment references stay hidden.",
              },
              {
                icon: Clock3,
                title: "Store-aware history",
                text: `${currentStoreName} orders appear first. Turn on the combined view only when you need both stores.`,
              },
            ].map(({ icon: Icon, title, text }, index) => (
              <div
                key={title}
                className="rounded-[22px] border border-[#E0E7E1] bg-white p-5 shadow-[0_8px_28px_rgba(30,63,43,0.05)]"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${pageTheme.stepIcon}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-serif text-2xl font-black text-[#E4EAE5]">
                    0{index + 1}
                  </span>
                </div>
                <h2 className="mt-4 font-serif text-lg font-bold text-[#213027]">
                  {title}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-[#748078]">
                  {text}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <AnimatePresence>
        {selectedOrder ? (
          <OrderDetailsModal
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
          />
        ) : null}
      </AnimatePresence>
    </main>
  );
}
