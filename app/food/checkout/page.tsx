"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Gift,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import {
  DeliveryPicker,
  type DeliverySelection,
} from "@/components/food/DeliveryPicker";
import { SlotPicker, type SlotSelection } from "@/components/food/SlotPicker";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import {
  FOOD_ADD_ONS,
  getAddOnCartItem,
  useFoodCart,
  type FoodCartItem,
} from "@/lib/food/cart";
import {
  openFoodOrderCheckout,
  type FoodOrderPaymentSummary,
} from "@/lib/food/razorpay-checkout";
import {
  FOOD_DELIVERY_ESTIMATE_NOTICE,
  FOOD_PICKUP_MAPS_URL,
  FOOD_PICKUP_READY_NOTICE,
} from "@/lib/food/order-config";
import {
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_CHOCOLATE_THRESHOLD,
  FOOD_REWARD_EARNING_THRESHOLD,
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
  FOOD_REWARD_VALIDITY_DAYS,
} from "@/lib/food/rewards";
import { bookSlot } from "@/lib/food/slots";
import {
  buildFoodOrderWhatsAppUrl,
  type FoodOrderNotifyParams,
} from "@/lib/food/whatsapp-notify";
import { PrintableInvoice } from "@/components/orders/PrintableInvoice";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";
const REWARD_WALLET_TOKEN_KEY = "bhagis_food_reward_wallet_token";
const REWARD_WALLET_PHONE_KEY = "bhagis_food_reward_wallet_phone";

type PaymentOption = "food_only" | "full";

type RewardWallet = {
  qualifyingDeliveredThisMonth: number;
  progressInCurrentMilestone: number;
  ordersUntilNextLoyaltyReward: number;
  coupons: Array<{
    code: string;
    rewardType: string;
    status: "PENDING" | "ACTIVE" | "REDEEMED" | "REVOKED" | "EXPIRED";
    expiresAt: number | null;
    minSubtotal: number;
    benefit: string;
  }>;
};

type Confirmation = FoodOrderPaymentSummary & {
  ownerWhatsAppUrl: string;
  customerName: string;
  customerPhone: string;
  confirmedAt: string;
  slot: SlotSelection;
  deliveryMode: "pickup" | "rapido";
  deliveryCoordinates: { lat: number; lon: number } | null;
  distanceKm: number | null;
  items: FoodCartItem[];
  couponCode: string | null;
  freeChocolates: boolean;
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(
    value,
  );
}

function SectionTitle({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E23744] text-xs font-bold text-white">
        {number}
      </span>
      <div>
        <h2 className="text-lg font-bold text-[#1C1C1C]">{title}</h2>
        <p className="mt-1 text-sm leading-5 text-[#696969]">{description}</p>
      </div>
    </div>
  );
}

export default function FoodCheckoutPage() {
  const {
    items,
    totalCount,
    totalPrice,
    addItem,
    removeOne,
    removeItem,
    incrementQuantity,
    clearCart,
  } = useFoodCart();

  const [selectedSlot, setSelectedSlot] = useState<SlotSelection | null>(null);
  const [deliverySelection, setDeliverySelection] = useState<DeliverySelection>(
    {
      mode: null,
      fee: 0,
      distanceKm: null,
      distanceMeters: null,
      coordinates: null,
      isConfirmed: false,
      isTooFar: false,
      distanceSource: null,
    },
  );
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentOption, setPaymentOption] =
    useState<PaymentOption>("food_only");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [appliedCouponType, setAppliedCouponType] = useState<string | null>(
    null,
  );
  const [couponError, setCouponError] = useState("");
  const [isCouponChecking, setIsCouponChecking] = useState(false);
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [showRewardModal, setShowRewardModal] = useState(false);
  const [couponCopied, setCouponCopied] = useState(false);
  const [rewardWallet, setRewardWallet] = useState<RewardWallet | null>(null);
  const checkoutAttemptKeyRef = useRef<string | null>(null);
  const previousItemCountRef = useRef(items.length);

  useLayoutEffect(() => {
    const previousItemCount = previousItemCountRef.current;
    previousItemCountRef.current = items.length;

    if (previousItemCount > 0 && items.length === 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [items.length]);

  // Scroll to top when order is confirmed so the user sees the success message
  useEffect(() => {
    if (confirmation) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [confirmation]);

  useEffect(() => {
    if (!/^\d{10}$/.test(customerPhone)) {
      setRewardWallet(null);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const token = window.localStorage.getItem(REWARD_WALLET_TOKEN_KEY);
        const tokenPhone = window.localStorage.getItem(REWARD_WALLET_PHONE_KEY);
        if (!token || tokenPhone !== customerPhone) {
          setRewardWallet(null);
          return;
        }
        const response = await fetch("/api/food-rewards/summary", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ phone: customerPhone }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (response.ok && result.ok) setRewardWallet(result);
      } catch {
        // The wallet is helpful context; checkout remains available if it cannot load.
      }
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [customerPhone]);

  const foodItems = items.filter((item) => !item.id.startsWith("addon--"));
  const addOnItems = items.filter((item) => item.id.startsWith("addon--"));
  const addOnsSubtotal = addOnItems.reduce(
    (sum, item) => sum + item.itemPrice * item.quantity,
    0,
  );
  const getAddOnQuantity = (addOnId: string) =>
    addOnItems.find((item) => item.id === `addon--${addOnId}`)?.quantity ?? 0;

  const isRapido = deliverySelection.mode === "delivery";
  const activeCoupon = appliedCoupon;
  const couponDiscount = activeCoupon
    ? appliedCouponType === "LOYALTY_500"
      ? Math.min(500, totalPrice)
      : Math.min(100, totalPrice * 0.5)
    : 0;
  const discountedSubtotal = totalPrice - couponDiscount;
  const freeDeliveryUnlocked =
    isRapido &&
    deliverySelection.isConfirmed &&
    totalPrice >= FOOD_FREE_DELIVERY_THRESHOLD &&
    deliverySelection.distanceMeters !== null &&
    deliverySelection.distanceMeters <= FOOD_FREE_DELIVERY_RADIUS_KM * 1000;
  const deliveryFee = freeDeliveryUnlocked ? 0 : deliverySelection.fee;
  const chargeNow = Math.ceil(
    isRapido && paymentOption === "food_only"
      ? discountedSubtotal
      : discountedSubtotal + deliveryFee,
  );
  const finalTotal =
    chargeNow + (isRapido && paymentOption === "food_only" ? deliveryFee : 0);

  const phoneValid = /^\d{10}$/.test(customerPhone);
  const customerValid = customerName.trim().length > 0 && phoneValid;
  const deliveryConfirmed =
    deliverySelection.mode !== null &&
    deliverySelection.isConfirmed &&
    !deliverySelection.isTooFar;
  const hasRequiredCheckoutDetails =
    selectedSlot !== null &&
    deliverySelection.mode !== null &&
    customerValid &&
    deliveryConfirmed &&
    foodItems.length > 0;
  const canSubmitOrder = hasRequiredCheckoutDetails && !isPaymentLoading;

  const applyCoupon = async () => {
    const normalized = couponInput.trim().toUpperCase();
    if (!/^(?:BK-[A-Z0-9]{4}-[A-Z0-9]{4}|[A-Z0-9]{10})$/.test(normalized)) {
      setCouponError("Enter a valid Bhagi's Kitchen coupon code.");
      setAppliedCoupon(null);
      setAppliedCouponType(null);
      return;
    }
    if (!phoneValid) {
      setCouponError(
        "Enter the 10-digit mobile number linked to this reward first.",
      );
      return;
    }
    setIsCouponChecking(true);
    setCouponError("");
    try {
      const response = await fetch("/api/food-coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: normalized,
          subtotal: totalPrice,
          phone: customerPhone,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        setAppliedCoupon(null);
        setAppliedCouponType(null);
        setCouponError(result.error ?? "This coupon could not be applied.");
        return;
      }
      setAppliedCoupon(result.code);
      setAppliedCouponType(result.rewardType);
      setCouponInput(result.code);
    } catch {
      setAppliedCoupon(null);
      setAppliedCouponType(null);
      setCouponError("Could not validate the coupon. Please try again.");
    } finally {
      setIsCouponChecking(false);
    }
  };

  const copyRewardCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCouponCopied(true);
      window.setTimeout(() => setCouponCopied(false), 1800);
    } catch {
      setCouponCopied(false);
    }
  };

  const buildWhatsAppMessage = () => {
    const itemLines = items.map(
      ({ dish, variantLabel, addOns, customization, quantity, itemPrice }) => {
        const name = variantLabel
          ? `${dish.name} (${variantLabel})`
          : dish.name;
        const details = [
          addOns?.length
            ? `Add-ons: ${addOns.map((addOn) => addOn.name).join(", ")}`
            : "",
          customization ? `Note: ${customization}` : "",
        ].filter(Boolean);
        return `- ${name} x ${quantity} = Rs.${formatPrice(itemPrice * quantity)}${
          details.length ? `\n  ${details.join("\n  ")}` : ""
        }`;
      },
    );
    const slotLine = selectedSlot
      ? `${selectedSlot.meal === "lunch" ? "Lunch" : "Dinner"} - ${selectedSlot.dateLabel}`
      : "Not selected - please confirm via chat";
    const deliveryText =
      deliverySelection.mode === "pickup"
        ? `Self pickup - ${FOOD_PICKUP_MAPS_URL}`
        : deliverySelection.mode === "delivery"
          ? `Door delivery (${deliverySelection.distanceKm ?? "pending"} km), estimated fee Rs.${formatPrice(deliveryFee)}`
          : "Not selected";
    const customerLines = customerName.trim()
      ? [
          `Name: ${customerName.trim()}`,
          customerPhone ? `Phone: ${customerPhone}` : "",
        ]
      : [];

    const message = [
      "Hi! I would like to place a Pulavs & Curries order.",
      "",
      ...customerLines,
      `Slot: ${slotLine}`,
      `Mode: ${deliveryText}`,
      "",
      "My order:",
      ...itemLines,
      ...(couponDiscount > 0
        ? [`Coupon ${activeCoupon}: -Rs.${formatPrice(couponDiscount)}`]
        : []),
      ...(totalPrice >= FOOD_FREE_CHOCOLATE_THRESHOLD
        ? ["Reward: 3 free Brown Chocolates"]
        : []),
      ...(freeDeliveryUnlocked ? ["Reward: Free delivery within 3 km"] : []),
      "",
      `Estimated order total: Rs.${formatPrice(finalTotal)}`,
      ...(isRapido && paymentOption === "food_only"
        ? [`Estimated amount payable to rider: Rs.${formatPrice(deliveryFee)}`]
        : []),
      "Please confirm availability and delivery time. Thank you!",
    ]
      .filter(Boolean)
      .join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  };

  const handlePayNow = async () => {
    if (
      !selectedSlot ||
      !hasRequiredCheckoutDetails ||
      deliverySelection.mode === null
    ) {
      return;
    }
    setIsPaymentLoading(true);
    setPaymentError(null);

    const delivery =
      deliverySelection.mode === "pickup"
        ? ({ mode: "pickup" } as const)
        : ({
            mode: "rapido",
            lat: deliverySelection.coordinates!.lat,
            lon: deliverySelection.coordinates!.lon,
            distanceKm: deliverySelection.distanceKm!,
          } as const);
    const effectivePaymentOption =
      deliverySelection.mode === "pickup" ? "full" : paymentOption;

    const idempotencyKey = checkoutAttemptKeyRef.current ?? crypto.randomUUID();
    checkoutAttemptKeyRef.current = idempotencyKey;

    await openFoodOrderCheckout({
      customer: { name: customerName.trim(), phone: customerPhone.trim() },
      items: items.map((item) => ({
        id: item.id,
        name: item.dish.name,
        price: item.itemPrice,
        quantity: item.quantity,
        variantLabel: item.variantLabel,
        category: item.dish.category,
      })),
      slot: {
        date: selectedSlot.dateStr,
        meal: selectedSlot.meal,
        dateLabel: selectedSlot.dateLabel,
      },
      delivery,
      paymentOption: effectivePaymentOption,
      idempotencyKey,
      couponCode: activeCoupon ?? undefined,
      onSuccess: (paymentSummary) => {
        checkoutAttemptKeyRef.current = null;
        if (paymentSummary.rewardWalletToken) {
          window.localStorage.setItem(
            REWARD_WALLET_TOKEN_KEY,
            paymentSummary.rewardWalletToken,
          );
          window.localStorage.setItem(
            REWARD_WALLET_PHONE_KEY,
            customerPhone.trim(),
          );
        }
        const notifyParams: FoodOrderNotifyParams = {
          orderId: paymentSummary.publicOrderId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          slot: { meal: selectedSlot.meal, dateLabel: selectedSlot.dateLabel },
          deliveryMode: delivery.mode,
          coordinates:
            delivery.mode === "rapido"
              ? { lat: delivery.lat, lon: delivery.lon }
              : null,
          items: items.map((item) => ({
            name: item.dish.name,
            quantity: item.quantity,
            itemPrice: item.itemPrice,
          })),
          subtotal: paymentSummary.subtotal - paymentSummary.discount,
          deliveryFee: paymentSummary.estimatedDeliveryFee,
          paymentOption: effectivePaymentOption,
          amountPaid: paymentSummary.amountPaid,
        };

        bookSlot(selectedSlot.dateStr, selectedSlot.meal);
        setConfirmation({
          ...paymentSummary,
          ownerWhatsAppUrl: buildFoodOrderWhatsAppUrl(notifyParams),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          confirmedAt: new Date().toISOString(),
          slot: selectedSlot,
          deliveryMode: delivery.mode,
          deliveryCoordinates:
            delivery.mode === "rapido"
              ? { lat: delivery.lat, lon: delivery.lon }
              : null,
          distanceKm: paymentSummary.deliveryDistanceKm,
          items: items.map((item) => ({
            ...item,
            addOns: item.addOns ? [...item.addOns] : undefined,
          })),
          couponCode: paymentSummary.couponCode,
          freeChocolates:
            paymentSummary.subtotal >= FOOD_FREE_CHOCOLATE_THRESHOLD,
        });
        if (paymentSummary.rewardCouponCode) {
          setShowRewardModal(true);
        }
        clearCart();
        setIsPaymentLoading(false);
      },
      onError: (message) => {
        setPaymentError(message);
        setIsPaymentLoading(false);
      },
      onDismiss: () => {
        setIsPaymentLoading(false);
      },
    });
  };

  if (confirmation) {
    return (
      <main className="bg-[#F8F8F8] px-4 py-8 sm:py-12">
        <div className="mx-auto max-w-4xl space-y-5">
          <section className="border border-[#DCE9E0] bg-white px-5 py-8 text-center shadow-[0_12px_32px_rgba(28,28,28,0.05)] sm:px-10">
            <CheckCircle2 className="mx-auto h-16 w-16 text-[#25A65A]" />
            <p className="mt-5 text-xs font-bold uppercase tracking-[0.18em] text-[#E23744]">
              Payment verified and order confirmed
            </p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C] sm:text-4xl">
              Thank you, {confirmation.customerName}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#696969]">
              Your order has been recorded and Bhagi&apos;s Kitchen has been
              notified automatically. Keep this page as your order receipt.
            </p>

            <div className="mx-auto mt-6 grid max-w-2xl gap-3 border-y border-[#EFEFEF] py-4 text-left sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9A9A9A]">
                  Order ID
                </p>
                <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
                  BKF-{confirmation.publicOrderId}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9A9A9A]">
                  Placed on
                </p>
                <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
                  {new Date(confirmation.confirmedAt).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9A9A9A]">
                  Status
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-[#18864B]">
                  <ShieldCheck className="h-4 w-4" /> Payment verified
                </p>
              </div>
            </div>
          </section>

          {confirmation.rewardCouponCode ? (
            <section className="relative overflow-hidden border border-[#F2C46D] bg-gradient-to-br from-[#FFF9E8] via-white to-[#FFF0F1] px-5 py-6 shadow-[0_14px_34px_rgba(226,55,68,0.08)] sm:px-8">
              <div className="absolute -right-12 -top-16 h-40 w-40 rounded-full bg-[#FFD86B]/25 blur-2xl" />
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E23744] text-white shadow-lg shadow-[#E23744]/20">
                    <Gift className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#E23744]">
                      Your next-order reward
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1C1C]">
                      50% off, up to Rs.100
                    </h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-[#696969]">
                      Use it once on a food subtotal of Rs.
                      {FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL} or more. It
                      activates after this order is delivered, then remains
                      valid for {FOOD_REWARD_VALIDITY_DAYS} days.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyRewardCoupon(confirmation.rewardCouponCode!)
                  }
                  className="group flex min-w-56 items-center justify-between gap-4 rounded-xl border-2 border-dashed border-[#E23744]/45 bg-white px-4 py-3 text-left transition hover:border-[#E23744] hover:shadow-md"
                >
                  <span className="font-mono text-lg font-black tracking-[0.16em] text-[#1C1C1C]">
                    {confirmation.rewardCouponCode}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E23744]">
                    {couponCopied ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </span>
                </button>
              </div>
            </section>
          ) : null}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-5">
              <section className="border border-[#E9E9EB] bg-white p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <ReceiptText className="h-5 w-5 text-[#E23744]" />
                  <h2 className="text-lg font-bold text-[#1C1C1C]">
                    Items ordered
                  </h2>
                </div>
                <div className="mt-4 divide-y divide-[#EFEFEF] border-y border-[#EFEFEF]">
                  {confirmation.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-4 py-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#1C1C1C]">
                          {item.dish.name}
                          {item.variantLabel ? ` (${item.variantLabel})` : ""}
                        </p>
                        <p className="mt-1 text-xs text-[#696969]">
                          Qty {item.quantity} x Rs.{formatPrice(item.itemPrice)}
                        </p>
                        {item.addOns?.length ? (
                          <p className="mt-1 text-xs leading-5 text-[#696969]">
                            Add-ons:{" "}
                            {item.addOns.map((addOn) => addOn.name).join(", ")}
                          </p>
                        ) : null}
                        {item.customization ? (
                          <p className="mt-1 text-xs italic leading-5 text-[#696969]">
                            Instruction: {item.customization}
                          </p>
                        ) : null}
                      </div>
                      <p className="shrink-0 text-sm font-bold text-[#1C1C1C]">
                        Rs.{formatPrice(item.itemPrice * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
                {confirmation.freeChocolates ? (
                  <div className="mt-4 flex items-center justify-between bg-[#FFF8F0] px-4 py-3 text-sm font-semibold text-[#7A3500]">
                    <span>Reward: 3 Brown Chocolates</span>
                    <span>FREE</span>
                  </div>
                ) : null}
              </section>

              <section className="border border-[#E9E9EB] bg-white p-5 sm:p-6">
                <h2 className="text-lg font-bold text-[#1C1C1C]">
                  Fulfilment details
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-[#E23744]" />
                    <div>
                      <p className="text-xs font-semibold text-[#696969]">
                        Meal slot
                      </p>
                      <p className="mt-1 text-sm font-bold capitalize text-[#1C1C1C]">
                        {confirmation.slot.meal} - {confirmation.slot.dateLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[#E23744]" />
                    <div>
                      <p className="text-xs font-semibold text-[#696969]">
                        Customer contact
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
                        {confirmation.customerName} - +91{" "}
                        {confirmation.customerPhone}
                      </p>
                    </div>
                  </div>
                </div>

                {confirmation.deliveryMode === "pickup" ? (
                  <div className="mt-5 border border-[#F1D2D5] bg-[#FFF8F8] p-4">
                    <div className="flex items-start gap-3">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#E23744]" />
                      <div>
                        <p className="text-sm font-bold text-[#1C1C1C]">
                          Self pickup from Bhagi&apos;s Kitchen
                        </p>
                        <p className="mt-1 text-xs leading-5 text-[#696969]">
                          {FOOD_PICKUP_READY_NOTICE}
                        </p>
                        <a
                          href={FOOD_PICKUP_MAPS_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#E23744] underline underline-offset-4"
                        >
                          <MapPin className="h-3.5 w-3.5" /> Open pickup point
                          in Google Maps
                        </a>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 border border-[#E9E9EB] bg-[#F8F8F8] p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-bold text-[#1C1C1C]">
                          Door delivery
                        </p>
                        <p className="mt-1 text-xs text-[#696969]">
                          Confirmed distance: {confirmation.distanceKm ?? "-"}{" "}
                          km
                        </p>
                      </div>
                      {confirmation.deliveryCoordinates ? (
                        <a
                          href={`https://www.google.com/maps?q=${confirmation.deliveryCoordinates.lat},${confirmation.deliveryCoordinates.lon}`}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 text-xs font-bold text-[#E23744] underline underline-offset-4"
                        >
                          View delivery pin
                        </a>
                      ) : null}
                    </div>
                  </div>
                )}
              </section>
            </div>

            <aside className="border border-[#E9E9EB] bg-white p-5 lg:sticky lg:top-24">
              <h2 className="text-lg font-bold text-[#1C1C1C]">
                Payment summary
              </h2>
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between text-[#696969]">
                  <span>Item subtotal</span>
                  <span className="font-semibold text-[#1C1C1C]">
                    Rs.{formatPrice(confirmation.subtotal)}
                  </span>
                </div>
                {confirmation.discount > 0 ? (
                  <div className="flex justify-between font-semibold text-[#18864B]">
                    <span>{confirmation.couponCode ?? "Offer discount"}</span>
                    <span>-Rs.{formatPrice(confirmation.discount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-[#696969]">
                  <span>Est. Delivery Fee</span>
                  <span
                    className={`font-semibold ${confirmation.estimatedDeliveryFee === 0 ? "text-[#18864B]" : "text-[#1C1C1C]"}`}
                  >
                    {confirmation.deliveryMode === "rapido" &&
                    confirmation.estimatedDeliveryFee === 0 &&
                    confirmation.originalEstimatedDeliveryFee > 0 ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="text-[#8A8A8A] line-through">
                          Rs.
                          {formatPrice(
                            confirmation.originalEstimatedDeliveryFee,
                          )}
                        </span>
                        <span>FREE</span>
                      </span>
                    ) : confirmation.deliveryMode === "pickup" ? (
                      "FREE"
                    ) : (
                      `Rs.${formatPrice(confirmation.estimatedDeliveryFee)}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-dashed border-[#DADADA] pt-3 font-bold text-[#1C1C1C]">
                  <span>Estimated order total</span>
                  <span>Rs.{formatPrice(confirmation.orderTotal)}</span>
                </div>
                <div className="flex justify-between border-t border-[#EFEFEF] pt-3 text-[#18864B]">
                  <span className="font-semibold">Paid online</span>
                  <span className="font-bold">
                    Rs.{formatPrice(confirmation.amountPaid)}
                  </span>
                </div>
                <div
                  className={`flex justify-between border-t pt-3 ${confirmation.remainingDue > 0 ? "border-[#F2C997] text-[#9A4C00]" : "border-[#EFEFEF] text-[#18864B]"}`}
                >
                  <span className="font-semibold">Remaining to pay</span>
                  <span className="font-bold">
                    Rs.{formatPrice(confirmation.remainingDue)}
                  </span>
                </div>
              </div>

              {confirmation.remainingDue > 0 ? (
                <div className="mt-5 border border-[#F2C997] bg-[#FFF8F0] p-4 text-xs leading-5 text-[#7A3500]">
                  <p className="font-bold">Payment due to the rider</p>
                  <p className="mt-1">
                    Pay the estimated delivery fee of Rs.
                    {formatPrice(confirmation.remainingDue)} directly to the
                    delivery rider. The final rider charge may vary.
                  </p>
                </div>
              ) : confirmation.deliveryMode === "rapido" ? (
                <div className="mt-5 border border-[#D8E9DE] bg-[#F4FBF6] p-4 text-xs leading-5 text-[#315E3F]">
                  <p className="font-bold">No payment due on delivery</p>
                  <p className="mt-1">{FOOD_DELIVERY_ESTIMATE_NOTICE}</p>
                </div>
              ) : (
                <div className="mt-5 border border-[#D8E9DE] bg-[#F4FBF6] p-4 text-xs leading-5 text-[#315E3F]">
                  Your order is fully paid. No amount remains to be collected at
                  pickup.
                </div>
              )}

              <a
                href={confirmation.ownerWhatsAppUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-[#25D366] px-5 py-3 text-sm font-bold text-[#1A9D4C] transition hover:bg-[#F0FFF5]"
              >
                <MessageCircle className="h-5 w-5" />
                Send order copy on WhatsApp
              </a>
              <Link
                href="/food/all"
                className="mt-3 flex min-h-12 w-full items-center justify-center rounded-lg bg-[#E23744] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C62835]"
              >
                Back to menu
              </Link>
            </aside>
          </div>

          <PrintableInvoice
            theme="food"
            orderNumber={`BKF-${confirmation.publicOrderId}`}
            issuedAt={new Date(confirmation.confirmedAt).toLocaleString(
              "en-IN",
              {
                dateStyle: "medium",
                timeStyle: "short",
              },
            )}
            customerName={confirmation.customerName}
            customerPhone={confirmation.customerPhone}
            items={[
              ...confirmation.items.map((item) => ({
                name: item.dish.name,
                details:
                  [
                    item.variantLabel,
                    item.addOns?.length
                      ? `Add-ons: ${item.addOns.map((addOn) => addOn.name).join(", ")}`
                      : "",
                    item.customization
                      ? `Instruction: ${item.customization}`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ") || undefined,
                quantity: item.quantity,
                unitPrice: item.itemPrice,
                total: item.itemPrice * item.quantity,
              })),
              ...(confirmation.freeChocolates
                ? [
                    {
                      name: "Brown Chocolates",
                      details: "Complimentary order reward",
                      quantity: 3,
                      unitPrice: 0,
                      total: 0,
                    },
                  ]
                : []),
            ]}
            subtotal={confirmation.subtotal}
            deliveryLabel="Estimated delivery"
            deliveryFee={confirmation.estimatedDeliveryFee}
            originalDeliveryFee={confirmation.originalEstimatedDeliveryFee}
            couponCode={confirmation.couponCode}
            savings={
              confirmation.discount +
              Math.max(
                0,
                confirmation.originalEstimatedDeliveryFee -
                  confirmation.estimatedDeliveryFee,
              )
            }
            orderTotal={confirmation.orderTotal}
            amountPaid={confirmation.amountPaid}
            amountDue={confirmation.remainingDue}
            paymentId={confirmation.paymentId}
            fulfilmentTitle={
              confirmation.deliveryMode === "pickup"
                ? "Pickup details"
                : "Delivery details"
            }
            fulfilmentDetails={`${confirmation.slot.meal === "lunch" ? "Lunch" : "Dinner"} · ${confirmation.slot.dateLabel} · ${
              confirmation.deliveryMode === "pickup"
                ? "Self pickup from Bhagi's Kitchen"
                : `Door delivery (${confirmation.distanceKm ?? "-"} km)`
            }`}
            instructions={[
              ...(confirmation.remainingDue > 0
                ? [
                    `Pay the estimated delivery amount of Rs.${formatPrice(confirmation.remainingDue)} to the rider.`,
                    "The final rider charge may vary from the estimate.",
                  ]
                : confirmation.deliveryMode === "pickup"
                  ? [FOOD_PICKUP_READY_NOTICE]
                  : [FOOD_DELIVERY_ESTIMATE_NOTICE]),
              ...(confirmation.rewardCouponCode
                ? [
                    `Pending next-order reward: ${confirmation.rewardCouponCode} gives 50% off up to Rs.100 on a food subtotal of Rs.${FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL} or more. It activates after this order is delivered and is then valid for ${FOOD_REWARD_VALIDITY_DAYS} days.`,
                  ]
                : []),
            ]}
            promotionDetails={[
              ...(confirmation.couponCode
                ? [
                    `Coupon ${confirmation.couponCode}: Rs.${formatPrice(confirmation.discount)} saved`,
                  ]
                : []),
              ...confirmation.automaticBenefits,
              ...(confirmation.deliveryMode === "rapido" &&
              confirmation.distanceKm !== null
                ? [
                    confirmation.deliveryDistanceSource ===
                    "conservative_estimate"
                      ? `Server-calculated conservative delivery estimate: ${confirmation.distanceKm.toFixed(1)} km`
                      : `Server-verified routed delivery distance: ${confirmation.distanceKm.toFixed(1)} km`,
                  ]
                : []),
            ]}
            rewardDetails={
              confirmation.rewardCouponCode
                ? [
                    `Pending code ${confirmation.rewardCouponCode}`,
                    `50% off up to Rs.100; minimum food subtotal Rs.${FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL}`,
                    `Activates only after delivery; valid ${FOOD_REWARD_VALIDITY_DAYS} days from activation; one use only`,
                  ]
                : []
            }
          />
        </div>

        {showRewardModal && confirmation.rewardCouponCode ? (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1C1C1C]/65 px-4 py-8 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="food-reward-title"
          >
            <div className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_28px_90px_rgba(0,0,0,0.32)]">
              <div className="h-2 bg-gradient-to-r from-[#E23744] via-[#FFB300] to-[#E23744]" />
              <button
                type="button"
                onClick={() => setShowRewardModal(false)}
                className="absolute right-4 top-5 flex h-9 w-9 items-center justify-center rounded-full border border-[#E9E9EB] bg-white text-[#696969] transition hover:border-[#E23744] hover:text-[#E23744]"
                aria-label="Close reward message"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="px-6 pb-7 pt-8 text-center sm:px-9">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E23744] ring-8 ring-[#FFF8F8]">
                  <Gift className="h-8 w-8" />
                </span>
                <p className="mt-6 text-[10px] font-black uppercase tracking-[0.24em] text-[#E23744]">
                  Next-order reward earned
                </p>
                <h2
                  id="food-reward-title"
                  className="mt-2 font-serif text-3xl font-semibold text-[#1C1C1C]"
                >
                  Congratulations!
                </h2>
                <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-[#696969]">
                  You earned{" "}
                  <strong className="text-[#1C1C1C]">
                    50% off up to Rs.100
                  </strong>{" "}
                  for your next order. It is linked to this mobile number and
                  activates after this order is marked delivered.
                </p>

                <button
                  type="button"
                  onClick={() =>
                    copyRewardCoupon(confirmation.rewardCouponCode!)
                  }
                  className="mt-6 flex w-full items-center justify-between rounded-2xl border-2 border-dashed border-[#E23744]/45 bg-[#FFF9F9] px-5 py-4 transition hover:border-[#E23744]"
                >
                  <span className="text-left">
                    <span className="block text-[9px] font-black uppercase tracking-[0.18em] text-[#9A9A9A]">
                      Your one-time code
                    </span>
                    <span className="mt-1 block font-mono text-xl font-black tracking-[0.18em] text-[#1C1C1C]">
                      {confirmation.rewardCouponCode}
                    </span>
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#E23744] shadow-sm">
                    {couponCopied ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Copy className="h-5 w-5" />
                    )}
                  </span>
                </button>

                <p className="mt-3 text-[11px] leading-5 text-[#9A9A9A]">
                  One successful use only, minimum food subtotal Rs.
                  {FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL}. The{" "}
                  {FOOD_REWARD_VALIDITY_DAYS}-day validity starts on delivery.
                </p>
                <button
                  type="button"
                  onClick={() => setShowRewardModal(false)}
                  className="mt-6 min-h-12 w-full rounded-full bg-[#E23744] px-6 text-sm font-bold text-white transition hover:bg-[#C62835]"
                >
                  View my confirmed order
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </main>
    );
  }

  return (
    <main className="bg-[#F8F8F8] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/food/all"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#696969] transition hover:text-[#E23744]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>

        <div className="mb-10 mt-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#E23744]">
            Secure Checkout
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1C1C1C] sm:text-4xl">
            Complete Your Order
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#696969]">
            Fill out your delivery details and pay securely via Razorpay.
          </p>
        </div>

        {items.length === 0 ? (
          <section className="mx-auto max-w-lg border border-dashed border-[#D8D8D8] bg-white px-6 py-12 text-center">
            <ShoppingBag className="mx-auto h-12 w-12 text-[#E23744]" />
            <h2 className="mt-5 text-xl font-bold text-[#1C1C1C]">
              Your cart is empty
            </h2>
            <p className="mt-2 text-sm text-[#696969]">
              Add dishes before starting checkout.
            </p>
            <Link
              href="/food/all"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#E23744] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C62835]"
            >
              Browse menu
              <ChevronRight className="h-4 w-4" />
            </Link>
          </section>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
            <div className="space-y-5">
              <section className="border border-[#E9E9EB] bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6">
                <SectionTitle
                  number="1"
                  title="Choose your meal time"
                  description="Reserve an available lunch or dinner slot."
                />
                <SlotPicker
                  whatsappNumber={WHATSAPP_NUMBER}
                  onSelectionChange={setSelectedSlot}
                />
              </section>

              <section className="border border-[#E9E9EB] bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6">
                <SectionTitle
                  number="2"
                  title="Pickup or door delivery"
                  description="Pick up for free or confirm your door delivery location."
                />
                <DeliveryPicker onSelectionChange={setDeliverySelection} />
              </section>

              <section className="border border-[#E9E9EB] bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6">
                <SectionTitle
                  number="3"
                  title="Add sides"
                  description="Add raita or gongura to complete your meal."
                />
                <div className="divide-y divide-[#EFEFEF] border-y border-[#EFEFEF]">
                  {FOOD_ADD_ONS.map((addOn) => {
                    const quantity = getAddOnQuantity(addOn.id);
                    const cartId = `addon--${addOn.id}`;
                    return (
                      <div
                        key={addOn.id}
                        className="flex items-center justify-between gap-4 py-4"
                      >
                        <div>
                          <h3 className="text-sm font-bold text-[#1C1C1C]">
                            {addOn.name}
                          </h3>
                          <p className="mt-1 text-xs text-[#696969]">
                            Rs.{addOn.price} each
                          </p>
                        </div>
                        {quantity > 0 ? (
                          <div className="flex items-center gap-3">
                            <span className="hidden text-sm font-bold text-[#1C1C1C] sm:block">
                              Rs.{addOn.price * quantity}
                            </span>
                            <div className="inline-flex h-9 items-center overflow-hidden rounded-full border border-[#F1B8BD]">
                              <button
                                type="button"
                                onClick={() => removeOne(cartId)}
                                className="flex h-full w-9 items-center justify-center text-[#E23744]"
                                aria-label={`Decrease ${addOn.name} quantity`}
                              >
                                <Minus className="h-4 w-4" />
                              </button>
                              <span className="w-8 text-center text-sm font-bold">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => incrementQuantity(cartId)}
                                className="flex h-full w-9 items-center justify-center text-[#E23744]"
                                aria-label={`Increase ${addOn.name} quantity`}
                              >
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(cartId)}
                              className="text-[#9A9A9A] transition hover:text-[#E23744]"
                              aria-label={`Remove ${addOn.name}`}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addItem(getAddOnCartItem(addOn))}
                            className="rounded-lg border border-[#E23744] px-4 py-2 text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
                {addOnsSubtotal > 0 ? (
                  <p className="mt-3 text-right text-xs font-semibold text-[#696969]">
                    Add-ons subtotal: Rs.{formatPrice(addOnsSubtotal)}
                  </p>
                ) : null}
              </section>

              <section className="border border-[#E9E9EB] bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6">
                <SectionTitle
                  number="4"
                  title="Your details"
                  description="We will use these details to contact you & confirm your order."
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="food-checkout-name"
                      className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#696969]"
                    >
                      Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9A9A]" />
                      <input
                        id="food-checkout-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={customerName}
                        onChange={(event) =>
                          setCustomerName(event.target.value)
                        }
                        placeholder="Your name"
                        className="w-full rounded-lg border border-[#DADADA] bg-[#F8F8F8] py-3 pl-10 pr-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#E23744] focus:bg-white focus:ring-2 focus:ring-[#FFF1F2]"
                      />
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="food-checkout-phone"
                      className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#696969]"
                    >
                      Mobile number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9A9A]" />
                      <input
                        id="food-checkout-phone"
                        type="tel"
                        required
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={10}
                        value={customerPhone}
                        onChange={(event) =>
                          setCustomerPhone(
                            event.target.value.replace(/\D/g, ""),
                          )
                        }
                        placeholder="10-digit number"
                        className="w-full rounded-lg border border-[#DADADA] bg-[#F8F8F8] py-3 pl-10 pr-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#E23744] focus:bg-white focus:ring-2 focus:ring-[#FFF1F2]"
                      />
                    </div>
                    {customerPhone.length > 0 && !phoneValid ? (
                      <p className="mt-2 text-xs font-medium text-[#D32F2F]">
                        Enter a valid 10-digit mobile number.
                      </p>
                    ) : null}
                  </div>
                </div>
              </section>
            </div>

            <aside className="border border-[#E9E9EB] bg-white shadow-[0_12px_32px_rgba(28,28,28,0.06)] lg:sticky lg:top-24">
              <div className="border-b border-[#E9E9EB] p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E23744]">
                      Your order
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[#1C1C1C]">
                      Order summary
                    </h2>
                  </div>
                  <span className="text-sm font-semibold text-[#696969]">
                    {totalCount} item{totalCount !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>

              <div className="max-h-80 divide-y divide-[#EFEFEF] overflow-y-auto px-5">
                {items.map((item) => (
                  <div key={item.id} className="py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold leading-5 text-[#1C1C1C]">
                          {item.dish.name}
                        </h3>
                        {item.variantLabel ? (
                          <p className="mt-1 text-xs text-[#E23744]">
                            {item.variantLabel}
                          </p>
                        ) : null}
                        {item.addOns?.length ? (
                          <p className="mt-1 text-xs leading-5 text-[#696969]">
                            {item.addOns.map((addOn) => addOn.name).join(", ")}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-xs font-semibold text-[#9A9A9A] transition hover:text-[#E23744]"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex h-8 items-center overflow-hidden rounded-full border border-[#F1B8BD]">
                        <button
                          type="button"
                          onClick={() => removeOne(item.id)}
                          className="flex h-full w-9 items-center justify-center text-[#E23744]"
                          aria-label={`Decrease ${item.dish.name} quantity`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => incrementQuantity(item.id)}
                          className="flex h-full w-9 items-center justify-center text-[#E23744]"
                          aria-label={`Increase ${item.dish.name} quantity`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#1C1C1C]">
                        Rs.{formatPrice(item.itemPrice * item.quantity)}
                      </span>
                    </div>
                    <Link
                      href="/food/all"
                      className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E9E9EB] px-4 py-3 text-sm font-semibold text-[#696969] transition hover:border-[#E23744] hover:text-[#E23744]"
                    >
                      Add more items
                    </Link>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E9E9EB] p-5">
                <OfferProgressBar store="food" collapsible />

                {rewardWallet ? (
                  <div className="mt-4 rounded-2xl border border-[#F0D7A4] bg-gradient-to-br from-[#FFF9E8] to-white p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#9A6700]">
                          My reward trail
                        </p>
                        <p className="mt-1 text-sm font-bold text-[#1C1C1C]">
                          {rewardWallet.progressInCurrentMilestone} of 7
                          delivered orders toward Rs.500
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#9A6700] shadow-sm">
                        {rewardWallet.ordersUntilNextLoyaltyReward} to go
                      </span>
                    </div>
                    <div className="relative mt-4 flex items-center justify-between before:absolute before:left-3 before:right-3 before:top-3 before:h-0.5 before:bg-[#F0D7A4]">
                      {Array.from({ length: 7 }, (_, index) => {
                        const reached =
                          index < rewardWallet.progressInCurrentMilestone;
                        return (
                          <span
                            key={index}
                            className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border text-[9px] font-black ${reached ? "border-[#E23744] bg-[#E23744] text-white" : "border-[#E8D39E] bg-white text-[#9A6700]"}`}
                            aria-label={`Reward checkpoint ${index + 1}${reached ? " completed" : ""}`}
                          >
                            {index + 1}
                          </span>
                        );
                      })}
                    </div>
                    {rewardWallet.coupons.length ? (
                      <div className="mt-4 space-y-2 border-t border-[#F0E2BF] pt-3">
                        {rewardWallet.coupons.map((coupon) => (
                          <button
                            key={coupon.code}
                            type="button"
                            disabled={coupon.status !== "ACTIVE"}
                            onClick={() => {
                              setCouponInput(coupon.code);
                            }}
                            className="flex w-full items-center justify-between rounded-xl bg-white px-3 py-2 text-left shadow-sm disabled:cursor-not-allowed disabled:opacity-65"
                          >
                            <span>
                              <span className="block font-mono text-xs font-black tracking-wider text-[#1C1C1C]">
                                {coupon.code}
                              </span>
                              <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-wider text-[#9A6700]">
                                {coupon.benefit} · Min Rs.{coupon.minSubtotal}
                              </span>
                            </span>
                            <span
                              className={`rounded-full px-2 py-1 text-[9px] font-black ${coupon.status === "ACTIVE" ? "bg-[#E8F6EC] text-[#18864B]" : "bg-[#FFF1D6] text-[#9A6700]"}`}
                            >
                              {coupon.status === "ACTIVE"
                                ? "Select"
                                : coupon.status === "PENDING"
                                  ? "After delivery"
                                  : coupon.status.toLowerCase()}
                            </span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="mt-5">
                  <label
                    htmlFor="food-checkout-coupon"
                    className="text-xs font-bold uppercase tracking-[0.12em] text-[#696969]"
                  >
                    Have A Coupon code ?
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="food-checkout-coupon"
                      value={couponInput}
                      onChange={(event) =>
                        setCouponInput(event.target.value.toUpperCase())
                      }
                      onKeyDown={(event) =>
                        event.key === "Enter" && applyCoupon()
                      }
                      maxLength={12}
                      placeholder="BK-AB12-CD34"
                      className="min-w-0 flex-1 rounded-lg border border-[#DADADA] bg-[#F8F8F8] px-3 py-2.5 text-sm font-semibold uppercase outline-none focus:border-[#E23744]"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      disabled={isCouponChecking}
                      className="rounded-lg bg-[#1C1C1C] px-4 text-xs font-bold text-white transition hover:bg-[#E23744] disabled:cursor-wait disabled:opacity-60"
                    >
                      {isCouponChecking ? "Checking..." : "Apply"}
                    </button>
                  </div>
                  {couponError ? (
                    <p className="mt-2 text-xs text-[#D32F2F]">{couponError}</p>
                  ) : activeCoupon ? (
                    <div className="mt-2 flex items-center justify-between text-xs font-semibold text-[#18864B]">
                      <span>
                        Coupon applied. You save Rs.
                        {formatPrice(couponDiscount)}.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponInput("");
                        }}
                        className="text-[#696969] underline underline-offset-2"
                      >
                        Remove
                      </button>
                    </div>
                  ) : null}
                </div>

                {isRapido &&
                deliverySelection.isConfirmed &&
                deliverySelection.distanceKm !== null ? (
                  <fieldset className="mt-5 border-t border-[#EFEFEF] pt-5">
                    <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#696969]">
                      Payment option
                    </legend>
                    <div className="mt-3 space-y-2">
                      <label
                        className={`flex cursor-pointer gap-3 border p-3 ${paymentOption === "food_only" ? "border-[#E23744] bg-[#FFF1F2]" : "border-[#E9E9EB]"}`}
                      >
                        <input
                          type="radio"
                          name="food-payment-option"
                          checked={paymentOption === "food_only"}
                          onChange={() => setPaymentOption("food_only")}
                          className="mt-1 accent-[#E23744]"
                        />
                        <span>
                          <span className="block text-sm font-bold text-[#1C1C1C]">
                            Pay food now - Rs.{formatPrice(discountedSubtotal)}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-[#696969]">
                            {freeDeliveryUnlocked
                              ? "Free delivery unlocked."
                              : `Pay the estimated delivery fee of Rs.${formatPrice(deliveryFee)} to the rider. The final rider charge may vary.`}
                          </span>
                        </span>
                      </label>
                      <label
                        className={`flex cursor-pointer gap-3 border p-3 ${paymentOption === "full" ? "border-[#E23744] bg-[#FFF1F2]" : "border-[#E9E9EB]"}`}
                      >
                        <input
                          type="radio"
                          name="food-payment-option"
                          checked={paymentOption === "full"}
                          onChange={() => setPaymentOption("full")}
                          className="mt-1 accent-[#E23744]"
                        />
                        <span>
                          <span className="block text-sm font-bold text-[#1C1C1C]">
                            Pay everything now - Rs.{formatPrice(finalTotal)}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-[#696969]">
                            Includes food and the estimated delivery fee.
                          </span>
                        </span>
                      </label>
                    </div>
                    {!freeDeliveryUnlocked ? (
                      <p className="mt-3 text-xs leading-5 text-[#696969]">
                        {FOOD_DELIVERY_ESTIMATE_NOTICE}
                      </p>
                    ) : null}
                  </fieldset>
                ) : null}

                <div className="mt-5 space-y-2 border-t border-dashed border-[#DADADA] pt-5 text-sm">
                  <div className="flex justify-between text-[#696969]">
                    <span>Item total</span>
                    <span className="font-semibold text-[#1C1C1C]">
                      Rs.{formatPrice(totalPrice)}
                    </span>
                  </div>
                  {couponDiscount > 0 ? (
                    <div className="flex justify-between font-semibold text-[#18864B]">
                      <span>{activeCoupon}</span>
                      <span>-Rs.{formatPrice(couponDiscount)}</span>
                    </div>
                  ) : null}
                  {totalPrice >= FOOD_FREE_CHOCOLATE_THRESHOLD ? (
                    <div className="flex justify-between font-semibold text-[#E23744]">
                      <span>3 Brown Chocolates</span>
                      <span>FREE</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-[#696969]">
                    <span>Est. Delivery Fee</span>
                    <span
                      className={`font-semibold ${deliverySelection.mode === "pickup" || freeDeliveryUnlocked ? "text-[#18864B]" : "text-[#1C1C1C]"}`}
                    >
                      {deliverySelection.mode === null ? (
                        "Select mode"
                      ) : deliverySelection.mode === "pickup" ? (
                        "FREE"
                      ) : !deliverySelection.isConfirmed ? (
                        "Confirm location"
                      ) : freeDeliveryUnlocked ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="text-[#8A8A8A] line-through">
                            Rs.{formatPrice(deliverySelection.fee)}
                          </span>
                          <span>FREE</span>
                        </span>
                      ) : (
                        `Rs.${formatPrice(deliveryFee)}`
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#EFEFEF] pt-3 text-base font-bold text-[#1C1C1C]">
                    <span>
                      {deliverySelection.mode === "delivery"
                        ? "Estimated total"
                        : "Total"}
                    </span>
                    <span>Rs.{formatPrice(finalTotal)}</span>
                  </div>
                </div>

                {paymentError ? (
                  <div className="mt-4 border border-[#E23744] bg-[#FFF1F2] px-3 py-3 text-xs leading-5 text-[#C62835]">
                    {paymentError}
                  </div>
                ) : null}

                {foodItems.length === 0 ? (
                  <p className="mt-4 text-xs font-semibold text-[#D32F2F]">
                    Add at least one dish before placing the order.
                  </p>
                ) : null}

                <button
                  type="button"
                  onClick={handlePayNow}
                  disabled={!canSubmitOrder}
                  className={`mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white transition active:scale-[0.99] ${
                    canSubmitOrder
                      ? "bg-[#E23744] shadow-[0_8px_20px_rgba(226,55,68,0.22)] hover:bg-[#C62835]"
                      : "cursor-not-allowed bg-[#B9B9B9]"
                  }`}
                >
                  {isPaymentLoading
                    ? "Opening secure payment..."
                    : `Pay Rs.${formatPrice(chargeNow)} and place order`}
                </button>

                {!hasRequiredCheckoutDetails ? (
                  <p className="mt-2 text-center text-[11px] font-medium leading-5 text-[#7A7A7A]">
                    Complete all required checkout details above to enable
                    ordering.
                  </p>
                ) : null}

                <p className="mt-3 text-center text-[10px] leading-5 text-[#7A7A7A]">
                  By placing this order, you agree to our{" "}
                  <Link
                    href="/terms-of-service"
                    className="font-semibold underline underline-offset-2 hover:text-[#E23744]"
                  >
                    Terms of Service
                  </Link>
                  ,{" "}
                  <Link
                    href="/shipping-policy"
                    className="font-semibold underline underline-offset-2 hover:text-[#E23744]"
                  >
                    Shipping &amp; Delivery Policy
                  </Link>
                  , and{" "}
                  <Link
                    href="/refund-policy"
                    className="font-semibold underline underline-offset-2 hover:text-[#E23744]"
                  >
                    Cancellation &amp; Refund Policy
                  </Link>
                  .
                </p>

                {canSubmitOrder ? (
                  <a
                    href={buildWhatsAppMessage()}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#25D366] px-4 py-3 text-sm font-bold text-[#1A9D4C] transition hover:bg-[#F0FFF5]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Order via WhatsApp instead
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="mt-3 flex min-h-11 w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-[#D1D1D1] bg-[#F7F7F7] px-4 py-3 text-sm font-bold text-[#9A9A9A]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Order via WhatsApp instead
                  </button>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
