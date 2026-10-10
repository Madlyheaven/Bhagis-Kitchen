"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Clock3,
  CreditCard,
  Gift,
  LockKeyhole,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { formatIndianAmount } from "@/lib/formatters/currency";
import { getCustomerOrderAccess } from "@/lib/my-orders-storage";
import type {
  CustomerOrder,
  MyOrdersResponse,
  OrderStore,
} from "@/features/my-orders/types";

type OrderFilter = "all" | OrderStore;

const whatsappNumber =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const supportUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent("Hi! I need help accessing My Orders.")}`;

const STORE_STYLES = {
  shelf: {
    name: "Shelf Collection",
    icon: ShoppingBag,
    accent: "#1B4332",
    soft: "#EDF8F0",
    border: "#CFE5D6",
    gradient: "from-[#123A2A] via-[#1F684A] to-[#55A876]",
  },
  food: {
    name: "Pulavs & Curries",
    icon: UtensilsCrossed,
    accent: "#E23744",
    soft: "#FFF1F2",
    border: "#F5CFD3",
    gradient: "from-[#A9182C] via-[#E23744] to-[#FF9A26]",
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
  const visibleItems = order.items.slice(0, 2);
  const remainingItems = Math.max(0, order.items.length - visibleItems.length);

  return (
    <motion.button
      layout
      type="button"
      onClick={() => onOpen(order)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.24 }}
      className="group overflow-hidden rounded-[26px] border bg-white text-left shadow-[0_12px_40px_rgba(26,38,20,0.07)] transition-shadow hover:shadow-[0_20px_55px_rgba(26,38,20,0.13)]"
      style={{ borderColor: style.border }}
      aria-label={`View complete details for ${order.orderNumber}`}
    >
      <div className={`h-2 bg-gradient-to-r ${style.gradient}`} />
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: style.soft, color: style.accent }}
            >
              <StoreIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p
                className="text-[10px] font-black uppercase tracking-[0.18em]"
                style={{ color: style.accent }}
              >
                {style.name}
              </p>
              <h2 className="mt-0.5 truncate font-serif text-xl font-bold text-[#17201A]">
                {order.orderNumber}
              </h2>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wide ${statusClasses(order.status)}`}
          >
            {titleCase(order.status)}
          </span>
        </div>

        <div className="mt-5 space-y-2.5 border-y border-dashed border-[#DFE5DF] py-4">
          {visibleItems.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-4">
              <p className="min-w-0 truncate text-sm font-semibold text-[#2C382F]">
                <span className="mr-2 text-[#8A968C]">{item.quantity}x</span>
                {item.name}
              </p>
              <span className="shrink-0 text-sm font-bold text-[#17201A]">
                Rs.{formatIndianAmount(item.totalPrice)}
              </span>
            </div>
          ))}
          {remainingItems > 0 ? (
            <p className="text-xs font-semibold text-[#7B887E]">
              + {remainingItems} more {remainingItems === 1 ? "item" : "items"}
            </p>
          ) : null}
        </div>

        <div className="mt-4 flex items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-1.5 text-xs text-[#7B887E]">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatDate(order.placedAt)}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#9AA29B]">
              {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
              {order.deliveryMode ? ` · ${order.deliveryMode}` : ""}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8A968C]">
              Order total
            </p>
            <p className="font-serif text-2xl font-black" style={{ color: style.accent }}>
              Rs.{formatIndianAmount(order.orderTotal)}
            </p>
          </div>
        </div>

        <div
          className="mt-5 flex items-center justify-between rounded-xl px-4 py-3 text-xs font-black uppercase tracking-[0.12em] transition-transform group-hover:translate-x-0.5"
          style={{ backgroundColor: style.soft, color: style.accent }}
        >
          View complete order
          <ChevronRight className="h-4 w-4" />
        </div>
      </div>
    </motion.button>
  );
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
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
        <div className={`relative overflow-hidden bg-gradient-to-r ${style.gradient} px-5 py-6 text-white sm:px-7`}>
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
                <h2 id="order-details-title" className="font-serif text-2xl font-bold sm:text-3xl">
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
                  <ReceiptText className="h-5 w-5" style={{ color: style.accent }} />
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
                          style={{ backgroundImage: toBackgroundImage(item.imageUrl) }}
                        />
                      ) : (
                        <span
                          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
                          style={{ backgroundColor: style.soft, color: style.accent }}
                        >
                          {item.isReward ? <Gift className="h-5 w-5" /> : <Package className="h-5 w-5" />}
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
                          Qty {item.quantity} · Rs.{formatIndianAmount(item.unitPrice)} each
                        </p>
                        {item.detail ? (
                          <p className="mt-1 text-xs text-[#7B887E]">{item.detail}</p>
                        ) : null}
                      </div>
                      <p className="shrink-0 text-sm font-black text-[#202A23]">
                        {item.isReward ? "FREE" : `Rs.${formatIndianAmount(item.totalPrice)}`}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-[#DFE7E0] bg-white p-5">
                <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#202A23]">
                  <MapPin className="h-5 w-5" style={{ color: style.accent }} />
                  Fulfilment details
                </h3>
                <div className="mt-3 divide-y divide-[#EDF0ED]">
                  <DetailRow label="Customer" value={order.customerName} />
                  <DetailRow label="Mobile" value={`+91 ${order.customerPhone}`} />
                  {order.customerEmail ? <DetailRow label="Email" value={order.customerEmail} /> : null}
                  {order.deliveryMode ? <DetailRow label="Method" value={order.deliveryMode} /> : null}
                  {order.mealSlot ? <DetailRow label="Meal slot" value={titleCase(order.mealSlot)} /> : null}
                  {order.distanceKm != null ? <DetailRow label="Distance" value={`${order.distanceKm.toFixed(1)} km`} /> : null}
                  {order.deliveryAddress ? <DetailRow label="Delivery address" value={order.deliveryAddress} /> : null}
                  {order.waybill ? <DetailRow label="Waybill" value={order.waybill} /> : null}
                  {order.estimatedDeliveryAt ? <DetailRow label="Estimated delivery" value={formatDate(order.estimatedDeliveryAt, true)} /> : null}
                  {order.deliveredAt ? <DetailRow label="Delivered on" value={formatDate(order.deliveredAt, true)} /> : null}
                </div>
                {order.trackingUrl ? (
                  <a
                    href={order.trackingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl border text-sm font-bold transition hover:brightness-95"
                    style={{ borderColor: style.border, backgroundColor: style.soft, color: style.accent }}
                  >
                    <Truck className="h-4 w-4" /> Track shipment
                  </a>
                ) : null}
              </section>
            </div>

            <section className="h-fit rounded-2xl border border-[#DFE7E0] bg-white p-5 md:sticky md:top-0">
              <h3 className="flex items-center gap-2 font-serif text-lg font-bold text-[#202A23]">
                <CreditCard className="h-5 w-5" style={{ color: style.accent }} />
                Payment summary
              </h3>
              <div className="mt-3 divide-y divide-[#EDF0ED]">
                <DetailRow label="Item subtotal" value={`Rs.${formatIndianAmount(order.subtotal)}`} />
                {order.discount > 0 ? (
                  <DetailRow
                    label={order.couponCode ? `Coupon (${order.couponCode})` : "Discount"}
                    value={<span className="text-emerald-700">-Rs.{formatIndianAmount(order.discount)}</span>}
                  />
                ) : null}
                <DetailRow
                  label="Delivery"
                  value={order.deliveryFee === 0 ? <span className="text-emerald-700">FREE</span> : `Rs.${formatIndianAmount(order.deliveryFee)}`}
                />
                <DetailRow label="Paid online" value={`Rs.${formatIndianAmount(order.amountPaid)}`} />
                {order.amountDue > 0 ? <DetailRow label="Due on delivery" value={`Rs.${formatIndianAmount(order.amountDue)}`} /> : null}
              </div>
              <div
                className="mt-4 flex items-center justify-between rounded-2xl px-4 py-4"
                style={{ backgroundColor: style.soft, color: style.accent }}
              >
                <span className="text-xs font-black uppercase tracking-[0.14em]">Order total</span>
                <span className="font-serif text-2xl font-black">Rs.{formatIndianAmount(order.orderTotal)}</span>
              </div>
              {order.paymentId ? (
                <div className="mt-4 rounded-xl bg-[#F7F8F6] p-3">
                  <p className="text-[9px] font-black uppercase tracking-[0.14em] text-[#8A968C]">Payment reference</p>
                  <p className="mt-1 break-all font-mono text-[11px] font-semibold text-[#4E5B51]">{order.paymentId}</p>
                </div>
              ) : null}
              {order.earnedCouponCode ? (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                  <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.13em]">
                    <Gift className="h-4 w-4" /> Reward earned
                  </p>
                  <p className="mt-1 font-mono text-base font-black tracking-wider">{order.earnedCouponCode}</p>
                </div>
              ) : null}
            </section>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

export function MyOrdersView() {
  const [phone, setPhone] = useState("");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [filter, setFilter] = useState<OrderFilter>("all");
  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredOrders = useMemo(
    () =>
      filter === "all"
        ? orders
        : orders.filter((order) => order.store === filter),
    [filter, orders],
  );
  const shelfCount = orders.filter((order) => order.store === "shelf").length;
  const foodCount = orders.filter((order) => order.store === "food").length;

  const onPhoneChange = (value: string) => {
    setPhone(value.replace(/\D/g, "").slice(0, 10));
    if (hasSearched) {
      setOrders([]);
      setHasSearched(false);
      setError(null);
      setFilter("all");
    }
  };

  const findOrders = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (phone.length !== 10) {
      setError("Please enter all 10 digits of your mobile number.");
      return;
    }

    const token = getCustomerOrderAccess(phone);
    if (!token) {
      setOrders([]);
      setHasSearched(true);
      setError(
        "For your privacy, this device has not yet been verified for that number. Open My Orders from a recent order confirmation, or contact us for help.",
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/my-orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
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
      setHasSearched(true);
      setFilter("all");
    } catch (lookupError) {
      setOrders([]);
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
    <main className="min-h-screen overflow-hidden bg-[#FBFAF5] text-[#17201A]">
      <section className="relative border-b border-[#DEE7DF] bg-white">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -left-32 -top-40 h-96 w-96 rounded-full bg-[#D8F3DC]/60 blur-3xl" />
          <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-[#FFE0D4]/65 blur-3xl" />
          <div className="absolute left-1/2 top-0 h-full w-px bg-gradient-to-b from-transparent via-[#E7DDD2] to-transparent" />
        </div>
        <div className="site-container relative py-12 sm:py-16 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[#DCE6DE] bg-white/85 px-4 py-2 shadow-sm backdrop-blur">
              <Sparkles className="h-4 w-4 text-[#C28B16]" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#536057]">
                Both stores · One order book
              </span>
            </div>
            <h1 className="mt-6 font-serif text-4xl font-black tracking-tight text-[#16251A] sm:text-6xl">
              Every order, {" "}
              <span className="bg-gradient-to-r from-[#1B6845] via-[#9A7B19] to-[#E23744] bg-clip-text text-transparent">
                beautifully organised.
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-[#6D796F] sm:text-base">
              Enter the mobile number used at checkout to see your Shelf Collection and Pulavs & Curries orders together.
            </p>

            <form
              onSubmit={findOrders}
              className="mx-auto mt-8 max-w-2xl rounded-[26px] border border-white/80 bg-white/90 p-3 shadow-[0_20px_65px_rgba(30,63,43,0.14)] backdrop-blur sm:flex sm:items-center sm:gap-3"
            >
              <div className="flex min-h-14 flex-1 items-center rounded-2xl border border-[#DCE5DD] bg-[#F8F8F4] px-4 focus-within:border-[#6BA982] focus-within:ring-4 focus-within:ring-[#D8F3DC]/60">
                <Phone className="h-5 w-5 shrink-0 text-[#3B7656]" />
                <span className="ml-3 border-r border-[#D6DED7] pr-3 text-sm font-bold text-[#4D5A50]">+91</span>
                <input
                  value={phone}
                  onChange={(event) => onPhoneChange(event.target.value)}
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="10 digit mobile number"
                  aria-label="Mobile number"
                  className="min-w-0 flex-1 bg-transparent px-3 text-base font-semibold tracking-[0.08em] text-[#17201A] outline-none placeholder:font-normal placeholder:tracking-normal placeholder:text-[#9AA49C]"
                />
                {phone.length > 0 ? (
                  <span className={`text-xs font-bold ${phone.length === 10 ? "text-emerald-600" : "text-[#A0A9A2]"}`}>
                    {phone.length}/10
                  </span>
                ) : null}
              </div>
              <button
                type="submit"
                disabled={isLoading || phone.length !== 10}
                className="mt-3 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#173F2D] to-[#2F7C55] px-6 text-sm font-black text-white shadow-lg shadow-[#1B6845]/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:mt-0 sm:w-auto"
              >
                {isLoading ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                {isLoading ? "Finding..." : "Find My Orders"}
              </button>
            </form>
            <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#839087]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#35825B]" />
              Your order history is protected with device verification.
            </p>
          </div>
        </div>
      </section>

      <section className="site-container py-10 sm:py-14">
        {error ? (
          <div className="mx-auto max-w-2xl rounded-[24px] border border-amber-200 bg-[#FFF9E9] p-6 text-center shadow-sm">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <LockKeyhole className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-serif text-xl font-bold text-[#4A3510]">Secure verification needed</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[#745E35]">{error}</p>
            <a
              href={supportUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#1B6845] px-5 py-2.5 text-xs font-black text-white transition hover:bg-[#145137]"
            >
              Get help on WhatsApp <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        ) : null}

        {hasSearched && !error ? (
          orders.length > 0 ? (
            <div>
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#6F7C72]">Order history</p>
                  <h2 className="mt-1 font-serif text-3xl font-black text-[#17201A] sm:text-4xl">Welcome back, food lover.</h2>
                  <p className="mt-2 text-sm text-[#738078]">Showing orders linked to +91 {phone}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    ["All", orders.length, "bg-[#FFF8E7] text-[#855C08]"],
                    ["Shelf", shelfCount, "bg-[#EDF8F0] text-[#1B6845]"],
                    ["Pulav", foodCount, "bg-[#FFF1F2] text-[#C92938]"],
                  ].map(([label, value, className]) => (
                    <div key={String(label)} className={`rounded-2xl px-4 py-3 ${className}`}>
                      <p className="text-2xl font-black leading-none">{value}</p>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.15em] opacity-75">{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 flex gap-2 overflow-x-auto pb-1">
                {([
                  ["all", "All orders", orders.length],
                  ["shelf", "Shelf Collection", shelfCount],
                  ["food", "Pulavs & Curries", foodCount],
                ] as const).map(([value, label, count]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-bold transition ${
                      filter === value
                        ? "border-[#243F2F] bg-[#243F2F] text-white shadow-md"
                        : "border-[#DCE4DD] bg-white text-[#647168] hover:border-[#98AE9D]"
                    }`}
                  >
                    {label} <span className="ml-1 opacity-70">{count}</span>
                  </button>
                ))}
              </div>

              <motion.div layout className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filteredOrders.map((order) => (
                    <OrderCard key={order.id} order={order} onOpen={setSelectedOrder} />
                  ))}
                </AnimatePresence>
              </motion.div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl rounded-[28px] border border-[#DDE6DF] bg-white px-6 py-12 text-center shadow-[0_15px_45px_rgba(30,63,43,0.07)]">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#EFF7F1] text-[#2F7C55]">
                <Package className="h-7 w-7" />
              </span>
              <h2 className="mt-5 font-serif text-2xl font-bold text-[#17201A]">No completed orders yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#738078]">We could not find any paid orders for +91 {phone}. Your next Shelf or Pulav order will appear here automatically.</p>
              <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/products" className="rounded-full bg-[#1B4332] px-6 py-3 text-xs font-black text-white">Shop Shelf Collection</Link>
                <Link href="/food/all" className="rounded-full bg-[#E23744] px-6 py-3 text-xs font-black text-white">Browse Pulavs & Curries</Link>
              </div>
            </div>
          )
        ) : !error ? (
          <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-3">
            {[
              { icon: Phone, title: "Enter your number", text: "Use the same 10-digit number you entered at checkout." },
              { icon: ShieldCheck, title: "Private by design", text: "A signed device key keeps addresses and purchases away from strangers." },
              { icon: Clock3, title: "Everything together", text: "Shelf and fresh-food orders appear in one chronological timeline." },
            ].map(({ icon: Icon, title, text }, index) => (
              <div key={title} className="rounded-[22px] border border-[#E0E7E1] bg-white p-5 shadow-[0_8px_28px_rgba(30,63,43,0.05)]">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF7F1] text-[#2F7C55]"><Icon className="h-5 w-5" /></span>
                  <span className="font-serif text-2xl font-black text-[#E4EAE5]">0{index + 1}</span>
                </div>
                <h2 className="mt-4 font-serif text-lg font-bold text-[#213027]">{title}</h2>
                <p className="mt-1.5 text-sm leading-6 text-[#748078]">{text}</p>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <AnimatePresence>
        {selectedOrder ? (
          <OrderDetailsModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
        ) : null}
      </AnimatePresence>
    </main>
  );
}
