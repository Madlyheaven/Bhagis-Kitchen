"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Package,
  MapPin,
  CreditCard,
  Clock,
  ShoppingBag,
  Truck,
  Phone,
  User,
  Tag,
  ChevronRight,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildStoreOrderWhatsAppUrl } from "@/lib/food/whatsapp-notify";
import { PrintableInvoice } from "@/components/orders/PrintableInvoice";
import { saveCustomerOrderAccess } from "@/lib/my-orders-storage";

interface OrderItem {
  id: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  imageKey?: string;
  weightGrams?: number;
}

interface Order {
  id: number;
  publicOrderId: number;
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  customerEmail: string | null;
  subtotal: string;
  shippingFee: string;
  couponCode: string | null;
  couponDiscount: string;
  total: string;
  razorpayPaymentId: string | null;
  razorpayOrderId: string | null;
  paymentStatus: string;
  status: string;
  shippingLine1: string;
  shippingLine2: string | null;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  delhiveryWaybill: string | null;
  delhiveryTrackingUrl: string | null;
  createdAt: number;
  updatedAt: number;
  promotionSnapshotJson: string;
}

function formatIST(timestamp: number): string {
  if (!timestamp) return "";
  return new Date(timestamp * 1000).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
}

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("id");
  const confirmationToken = searchParams.get("token");
  const hasConfirmationAccess = Boolean(orderId?.trim() && confirmationToken);
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [r2Url, setR2Url] = useState<string>("");
  const [loading, setLoading] = useState(hasConfirmationAccess);
  const [error, setError] = useState<string | null>(
    hasConfirmationAccess
      ? null
      : "No valid order confirmation link was found. Please complete a purchase to see your order confirmation."
  );

  useEffect(() => {
    if (!orderId || !confirmationToken) return;
    fetch(`/api/orders/${encodeURIComponent(orderId)}?token=${encodeURIComponent(confirmationToken)}`)
      .then((r) => {
        if (r.status === 403) throw new Error("access_denied");
        if (!r.ok) throw new Error("Order not found");
        return r.json();
      })
      .then(({ order, items, r2Url, customerOrdersToken }) => {
        setOrder(order);
        setItems(items);
        if (r2Url) setR2Url(r2Url);
        if (customerOrdersToken && order.customerPhone) {
          saveCustomerOrderAccess(order.customerPhone, customerOrdersToken);
        }
      })
      .catch((e) => setError(e.message === "access_denied"
        ? "This order confirmation link is invalid or has expired. Please check your order history."
        : e.message
      ))
      .finally(() => setLoading(false));
  }, [orderId, confirmationToken]);

  // Clear cart the moment this page mounts — order is paid, cart is stale.
  useEffect(() => {
    window.sessionStorage.removeItem("bhagis-kitchen-cart");
    window.dispatchEvent(new Event("bhagis-cart-updated"));
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FFFDF7] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 rounded-full border-4 border-[#D4E8DA] border-t-[#1B4332] animate-spin" />
          <p className="text-sm font-semibold text-[#40916C]">Loading your order…</p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="min-h-screen bg-[#FFFDF7] flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-400 mb-4">
            <Package className="h-8 w-8" />
          </div>
          <h1 className="font-serif text-2xl font-bold text-[#1A2614]">Order Not Found</h1>
          <p className="mt-2 text-sm text-[#7A9580]">
            We could not find this order. It may still be processing.
          </p>
          <Button asChild className="mt-6 rounded-full bg-[#1B4332] px-8 text-white hover:bg-[#2D6A4F]">
            <Link href="/products">Continue Shopping</Link>
          </Button>
        </div>
      </main>
    );
  }

  const subtotal = Number(order.subtotal) || 0;
  const shippingFee = Number(order.shippingFee) || 0;
  const couponDiscount = Number(order.couponDiscount) || 0;
  // total may be null on orders created before the column had a default;
  // fall back to computing it so customers never see "NaN"
  const total = Number(order.total) || (subtotal - couponDiscount);
  const publicOrderId = order.publicOrderId ?? order.id;
  const orderNumber = `BK-${publicOrderId}`;
  let promotionSnapshot: {
    shippingBeforeDiscount?: number;
    shippingCharged?: number;
    merchandiseDiscount?: number;
    totalSavings?: number;
    shippingReward?: string | null;
    rulesVersion?: string;
  } = {};
  try {
    promotionSnapshot = JSON.parse(order.promotionSnapshotJson || "{}");
  } catch {
    promotionSnapshot = {};
  }
  const merchandiseDiscount =
    promotionSnapshot.merchandiseDiscount ?? couponDiscount;
  const totalSavings = promotionSnapshot.totalSavings ?? couponDiscount;
  const deliveryAddress = [
    order.shippingLine1,
    order.shippingLine2,
    order.shippingCity,
    order.shippingState,
    order.shippingPincode,
  ].filter(Boolean).join(", ");

  return (
    <main className="min-h-screen bg-[#FFFDF7] py-10 sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">

        {/* ── Success Hero ─────────────────────────────────────────────────── */}
        <div className="mb-10 flex flex-col items-center text-center">
          <div className="relative mb-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#D8F3DC]">
              <CheckCircle2 className="h-10 w-10 text-[#1B4332]" strokeWidth={1.8} />
            </div>
            <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1B4332] text-[10px] font-black text-white">
              ✓
            </span>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#40916C]">
            Payment Successful
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1A2614] sm:text-4xl">
            Order Confirmed! 🎉
          </h1>
          <p className="mt-3 max-w-md text-sm text-[#7A9580]">
            Thank you, <span className="font-semibold text-[#1A2614]">{order.customerFirstName} {order.customerLastName}</span>!
            Your order has been placed and is being prepared.
          </p>

          {/* ── Owner WhatsApp Notification ──────────────────────────────── */}
          <a
            href={buildStoreOrderWhatsAppUrl({
              orderId: publicOrderId,
              orderRef: orderNumber,
              customerFirstName: order.customerFirstName,
              customerLastName: order.customerLastName,
              customerPhone: order.customerPhone,
              addressLine1: order.shippingLine1,
              addressLine2: order.shippingLine2,
              city: order.shippingCity,
              state: order.shippingState,
              pincode: order.shippingPincode,
              items: items.map((i) => ({
                productName: i.productName,
                quantity: i.quantity,
                unitPrice: i.unitPrice,
                totalPrice: i.totalPrice,
              })),
              subtotal: Number(order.subtotal) || 0,
              shippingFee: Number(order.shippingFee) || 0,
              total: Number(order.total) || 0,
              razorpayPaymentId: order.razorpayPaymentId,
            })}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#25D366]/20 transition hover:bg-[#1eb558] active:scale-95"
          >
            <MessageCircle className="h-4 w-4" />
            Notify Bhagi&apos;s Kitchen on WhatsApp
          </a>
        </div>

        {/* ── Order Meta Strip ─────────────────────────────────────────────── */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              icon: <Tag className="h-4 w-4" />,
              label: "Order ID",
              value: orderNumber,
            },
            {
              icon: <Clock className="h-4 w-4" />,
              label: "Placed On",
              value: formatIST(order.updatedAt || order.createdAt),
            },
            {
              icon: <CreditCard className="h-4 w-4" />,
              label: "Payment",
              value: order.paymentStatus === "paid" ? "Paid ✓" : order.paymentStatus,
            },
            {
              icon: <Package className="h-4 w-4" />,
              label: "Status",
              value: order.status.charAt(0).toUpperCase() + order.status.slice(1),
            },
          ].map(({ icon, label, value }) => (
            <div
              key={label}
              className="flex flex-col gap-1 rounded-2xl border border-[#D4E8DA] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center gap-1.5 text-[#40916C]">
                {icon}
                <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
              </div>
              <span className="text-sm font-bold text-[#1A2614] leading-tight">{value}</span>
            </div>
          ))}
        </div>

        {/* ── Main Content Grid ────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* ── Left Column: Items & Payment ── */}
          <div className="lg:col-span-7 space-y-6">

            {/* Items */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white shadow-[0_12px_40px_rgba(27,67,50,0.06)] p-6 sm:p-8">
              <h2 className="mb-5 flex items-center gap-2 font-serif text-lg font-semibold text-[#1B4332]">
                <ShoppingBag className="h-5 w-5 text-[#40916C]" /> Items Ordered
              </h2>
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-4 rounded-xl border border-[#EEF4EF] bg-[#F9F5ED] px-4 py-3"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#D4E8DA] bg-white">
                      {item.imageKey && r2Url ? (
                        <img
                          src={`${r2Url}/${item.imageKey}`}
                          alt={item.productName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gray-50">
                          <Package className="h-6 w-6 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#1A2614]">{item.productName}</p>
                      <p className="mt-0.5 text-[11px] text-[#7A9580]">
                        {item.weightGrams ? `${item.weightGrams}g • ` : ""}Qty: {item.quantity}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#1B4332]">₹{item.totalPrice}</p>
                      {item.quantity > 1 && (
                        <p className="text-[10px] text-[#7A9580]">₹{item.unitPrice} each</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pricing Breakdown */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white shadow-[0_12px_40px_rgba(27,67,50,0.06)] p-6 sm:p-8">
              <h2 className="mb-5 flex items-center gap-2 font-serif text-lg font-semibold text-[#1B4332]">
                <CreditCard className="h-5 w-5 text-[#40916C]" /> Payment Details
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5A7059] font-medium">Subtotal</span>
                  <span className="font-semibold text-[#1A2614]">₹{subtotal}</span>
                </div>
                {merchandiseDiscount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[#40916C] font-medium">
                      Coupon Discount {order.couponCode ? `(${order.couponCode})` : ""}
                    </span>
                    <span className="font-semibold text-[#40916C]">− ₹{merchandiseDiscount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#5A7059] font-medium">Shipping</span>
                  <span className="font-semibold text-[#1A2614]">
                    {shippingFee === 0 ? (
                      <span className="text-[#40916C]">Free</span>
                    ) : (
                      `₹${shippingFee}`
                    )}
                  </span>
                </div>
                {shippingFee === 0 &&
                  Number(promotionSnapshot.shippingBeforeDiscount) > 0 && (
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#40916C] font-medium">
                      {promotionSnapshot.shippingReward ===
                      "AUTO_FREE_SHIPPING_1299"
                        ? "Free-shipping reward (Rs.1,299+)"
                        : "Free-shipping benefit"}
                    </span>
                    <span className="text-[#40916C] font-medium">
                      Unlocked ✓
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-dashed border-[#D4E8DA] pt-3 text-base">
                  <span className="font-bold text-[#1B4332]">Grand Total</span>
                  <span className="font-black text-[#1B4332] text-lg">₹{total}</span>
                </div>
              </div>

              {/* Payment IDs */}
              {order.razorpayPaymentId && (
                <div className="mt-5 rounded-xl bg-[#F0FAF3] border border-[#D4E8DA] p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
                    <span className="text-[10px] shrink-0 font-bold uppercase tracking-wider text-[#7A9580]">
                      Payment ID
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#1A2614] break-all sm:text-right">
                      {order.razorpayPaymentId}
                    </span>
                  </div>
                </div>
              )}
            </div>

          </div>

          {/* ── Right Column: Customer & Delivery ── */}
          <div className="lg:col-span-5 space-y-6">

            {/* Customer Details */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white shadow-[0_12px_40px_rgba(27,67,50,0.06)] p-6 sm:p-8">
              <h2 className="mb-5 flex items-center gap-2 font-serif text-lg font-semibold text-[#1B4332]">
                <User className="h-5 w-5 text-[#40916C]" /> Customer Details
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A9580]">
                    Full Name
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#1A2614]">{order.customerFirstName} {order.customerLastName}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A9580]">
                    Phone
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-[#1A2614]">
                    <Phone className="h-3.5 w-3.5 text-[#40916C]" />
                    +91 {order.customerPhone}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A9580]">
                  Delivery Address
                </p>
                <p className="mt-1 flex items-start gap-1.5 text-sm font-semibold text-[#1A2614]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#40916C]" />
                  {[order.shippingLine1, order.shippingLine2, order.shippingCity, order.shippingState, order.shippingPincode].filter(Boolean).join(", ")}
                </p>
              </div>
            </div>

            {/* Delhivery Tracking */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white shadow-[0_12px_40px_rgba(27,67,50,0.06)] p-6 sm:p-8">
              <h2 className="mb-5 flex items-center gap-2 font-serif text-lg font-semibold text-[#1B4332]">
                <Truck className="h-5 w-5 text-[#40916C]" /> Shipment Tracking
              </h2>
              {order.delhiveryWaybill ? (
                <div className="rounded-xl border border-[#D4E8DA] bg-[#F0FAF3] p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A9580]">
                      Delhivery Waybill
                    </span>
                    <span className="font-mono text-sm font-bold text-[#1B4332]">
                      {order.delhiveryWaybill}
                    </span>
                  </div>
                  {order.delhiveryTrackingUrl && (
                    <a
                      href={order.delhiveryTrackingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full justify-center items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-3 text-xs font-bold text-white hover:bg-[#2D6A4F] transition-colors"
                    >
                      Track Your Shipment <ChevronRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#D4E8DA] bg-[#F9F5ED] px-4 py-6 text-center">
                  <Truck className="mx-auto h-8 w-8 text-[#A5C9B3] mb-2" />
                  <p className="text-sm font-semibold text-[#5A7059]">
                    Shipment is being arranged
                  </p>
                  <p className="mt-1 text-xs text-[#7A9580]">
                    Tracking details will be available shortly. We&apos;ll keep you posted!
                  </p>
                </div>
              )}
            </div>

          </div>

        </div>

        <PrintableInvoice
          theme="shelf"
          orderNumber={orderNumber}
          issuedAt={formatIST(order.updatedAt || order.createdAt)}
          customerName={`${order.customerFirstName} ${order.customerLastName}`.trim()}
          customerPhone={order.customerPhone}
          customerEmail={order.customerEmail}
          address={deliveryAddress}
          items={items.map((item) => ({
            name: item.productName,
            details: item.weightGrams ? `${item.weightGrams}g pack` : undefined,
            quantity: item.quantity,
            unitPrice: Number(item.unitPrice),
            total: Number(item.totalPrice),
          }))}
          subtotal={subtotal}
          deliveryLabel="Shipping"
          deliveryFee={shippingFee}
          originalDeliveryFee={promotionSnapshot.shippingBeforeDiscount}
          couponCode={order.couponCode}
          savings={totalSavings}
          orderTotal={total}
          amountPaid={order.paymentStatus === "paid" ? total : 0}
          amountDue={order.paymentStatus === "paid" ? 0 : total}
          paymentId={order.razorpayPaymentId}
          fulfilmentTitle="Delivery address"
          fulfilmentDetails={deliveryAddress}
          instructions={[
            "Inspect the parcel when it arrives and report transit damage promptly.",
            "Tracking details will appear once the shipment is handed to Delhivery.",
          ]}
          promotionDetails={[
            ...(order.couponCode
              ? [`Coupon ${order.couponCode} applied`]
              : ["No coupon applied"]),
            ...(totalSavings > 0
              ? [`Total verified saving: ₹${totalSavings}`]
              : []),
            ...(promotionSnapshot.shippingBeforeDiscount !== undefined &&
            promotionSnapshot.shippingBeforeDiscount !== shippingFee
              ? [`Shipping before reward: ₹${promotionSnapshot.shippingBeforeDiscount}; charged: ₹${shippingFee}`]
              : []),
          ]}
        />

        {/* ── CTA Buttons ──────────────────────────────────────────────────── */}
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          <Button
            asChild
            className="flex-1 rounded-full bg-[#1B4332] py-6 text-sm font-bold uppercase tracking-widest text-white hover:bg-[#2D6A4F]"
          >
            <Link href="/my-orders">Go To My Orders</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="flex-1 rounded-full border-2 border-[#D4E8DA] py-6 text-sm font-bold uppercase tracking-widest text-[#40916C] hover:bg-[#F0FAF3]"
          >
            <Link href="/products">Continue Shopping</Link>
          </Button>
        </div>

        <p className="mt-6 text-center text-[11px] uppercase tracking-wider text-[#A5C9B3]">
          Bhagi&apos;s Kitchen — Homestyle Goodness, Delivered Fresh
        </p>
      </div>
    </main>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#FFFDF7] flex items-center justify-center"><div className="h-12 w-12 rounded-full border-4 border-[#D4E8DA] border-t-[#1B4332] animate-spin" /></main>}>
      <OrderConfirmationContent />
    </Suspense>
  );
}
