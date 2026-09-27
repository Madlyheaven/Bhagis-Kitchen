"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { DeliveryPicker, type DeliverySelection } from "@/components/food/DeliveryPicker";
import { SlotPicker, type SlotSelection } from "@/components/food/SlotPicker";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { FOOD_ADD_ONS, getAddOnCartItem, useFoodCart } from "@/lib/food/cart";
import { openFoodOrderCheckout } from "@/lib/food/razorpay-checkout";
import {
  FOOD_COUPON_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_LADDU_THRESHOLD,
  FOOD_REWARD_COUPON_CODE,
  FOOD_REWARD_MAX_DISCOUNT,
} from "@/lib/food/rewards";
import { bookSlot } from "@/lib/food/slots";
import {
  buildFoodOrderWhatsAppUrl,
  type FoodOrderNotifyParams,
} from "@/lib/food/whatsapp-notify";

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";

type PaymentOption = "food_only" | "full";

type Confirmation = {
  orderId: number;
  ownerWhatsAppUrl: string;
  deliveryFee: number;
  deliveryMode: "pickup" | "rapido";
  paymentOption: PaymentOption;
};

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}

function SectionTitle({ number, title, description }: { number: string; title: string; description: string }) {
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
  const [deliverySelection, setDeliverySelection] = useState<DeliverySelection>({
    mode: "pickup",
    fee: 0,
    distanceKm: null,
    coordinates: null,
    isConfirmed: true,
    isTooFar: false,
  });
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentOption, setPaymentOption] = useState<PaymentOption>("food_only");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const foodItems = items.filter((item) => !item.id.startsWith("addon--"));
  const addOnItems = items.filter((item) => item.id.startsWith("addon--"));
  const addOnsSubtotal = addOnItems.reduce(
    (sum, item) => sum + item.itemPrice * item.quantity,
    0,
  );
  const getAddOnQuantity = (addOnId: string) =>
    addOnItems.find((item) => item.id === `addon--${addOnId}`)?.quantity ?? 0;

  const isRapido = deliverySelection.mode === "delivery";
  const couponEligible = totalPrice >= FOOD_COUPON_THRESHOLD;
  const couponDiscount =
    appliedCoupon === FOOD_REWARD_COUPON_CODE && couponEligible
      ? Math.min(FOOD_REWARD_MAX_DISCOUNT, totalPrice * 0.5)
      : 0;
  const discountedSubtotal = totalPrice - couponDiscount;
  const freeDeliveryUnlocked =
    isRapido &&
    totalPrice >= FOOD_FREE_DELIVERY_THRESHOLD &&
    deliverySelection.distanceKm !== null &&
    deliverySelection.distanceKm <= FOOD_FREE_DELIVERY_RADIUS_KM;
  const deliveryFee = freeDeliveryUnlocked ? 0 : deliverySelection.fee;
  const chargeNow =
    isRapido && paymentOption === "food_only"
      ? discountedSubtotal
      : discountedSubtotal + deliveryFee;
  const finalTotal = discountedSubtotal + deliveryFee;

  const phoneValid = /^\d{10}$/.test(customerPhone);
  const customerValid = customerName.trim().length > 0 && phoneValid;
  const deliveryConfirmed = deliverySelection.isConfirmed && !deliverySelection.isTooFar;
  const canPay =
    selectedSlot !== null &&
    customerValid &&
    deliveryConfirmed &&
    foodItems.length > 0;

  const applyCoupon = () => {
    const normalized = couponInput.trim().toUpperCase();
    if (normalized !== FOOD_REWARD_COUPON_CODE) {
      setCouponError("Enter a valid coupon code.");
      setAppliedCoupon(null);
      return;
    }
    if (!couponEligible) {
      setCouponError(
        `Add Rs.${formatPrice(FOOD_COUPON_THRESHOLD - totalPrice)} more to unlock this coupon.`,
      );
      setAppliedCoupon(null);
      return;
    }
    setCouponError("");
    setAppliedCoupon(normalized);
  };

  const buildWhatsAppMessage = () => {
    const itemLines = items.map(
      ({ dish, variantLabel, addOns, customization, quantity, itemPrice }) => {
        const name = variantLabel ? `${dish.name} (${variantLabel})` : dish.name;
        const details = [
          addOns?.length ? `Add-ons: ${addOns.map((addOn) => addOn.name).join(", ")}` : "",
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
        ? "Self pickup"
        : `Rapido delivery (${deliverySelection.distanceKm ?? "pending"} km), fee Rs.${formatPrice(deliveryFee)}`;
    const customerLines = customerName.trim()
      ? [`Name: ${customerName.trim()}`, customerPhone ? `Phone: ${customerPhone}` : ""]
      : [];

    const message = [
      "Hi! I would like to place a Ready to Eat order.",
      "",
      ...customerLines,
      `Slot: ${slotLine}`,
      `Mode: ${deliveryText}`,
      "",
      "My order:",
      ...itemLines,
      ...(couponDiscount > 0
        ? [`Coupon ${FOOD_REWARD_COUPON_CODE}: -Rs.${formatPrice(couponDiscount)}`]
        : []),
      ...(totalPrice >= FOOD_FREE_LADDU_THRESHOLD ? ["Reward: Free Dry Fruit Laddu"] : []),
      ...(freeDeliveryUnlocked ? ["Reward: Free delivery within 5 km"] : []),
      "",
      `Total: Rs.${formatPrice(finalTotal)}`,
      "Please confirm availability and delivery time. Thank you!",
    ]
      .filter(Boolean)
      .join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  };

  const handlePayNow = async () => {
    if (!selectedSlot || !canPay) return;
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
      couponCode: appliedCoupon ?? undefined,
      onSuccess: (orderId) => {
        const notifyParams: FoodOrderNotifyParams = {
          orderId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          slot: { meal: selectedSlot.meal, dateLabel: selectedSlot.dateLabel },
          deliveryMode: delivery.mode,
          coordinates:
            delivery.mode === "rapido" ? { lat: delivery.lat, lon: delivery.lon } : null,
          items: items.map((item) => ({
            name: item.dish.name,
            quantity: item.quantity,
            itemPrice: item.itemPrice,
          })),
          subtotal: discountedSubtotal,
          deliveryFee,
          paymentOption: effectivePaymentOption,
          amountPaid: chargeNow,
        };

        bookSlot(selectedSlot.dateStr, selectedSlot.meal);
        setConfirmation({
          orderId,
          ownerWhatsAppUrl: buildFoodOrderWhatsAppUrl(notifyParams),
          deliveryFee,
          deliveryMode: delivery.mode,
          paymentOption: effectivePaymentOption,
        });
        clearCart();
        setIsPaymentLoading(false);
      },
      onError: (message) => {
        setPaymentError(message);
        setIsPaymentLoading(false);
      },
      onDismiss: () => setIsPaymentLoading(false),
    });
  };

  if (confirmation) {
    return (
      <main className="bg-[#F8F8F8] px-4 py-12 sm:py-20">
        <section className="mx-auto max-w-xl border border-[#E9E9EB] bg-white px-5 py-10 text-center shadow-[0_16px_40px_rgba(28,28,28,0.07)] sm:px-10">
          <CheckCircle2 className="mx-auto h-16 w-16 text-[#25A65A]" />
          <p className="mt-6 text-xs font-bold uppercase tracking-[0.18em] text-[#E23744]">
            Order confirmed
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#1C1C1C]">
            Thank you, {customerName.trim()}
          </h1>
          <p className="mt-3 text-sm leading-6 text-[#696969]">
            Order #{confirmation.orderId} has been placed. Notify Bhagi&apos;s Kitchen on WhatsApp so the kitchen can acknowledge it quickly.
          </p>

          {confirmation.deliveryMode === "rapido" &&
          confirmation.paymentOption === "food_only" &&
          confirmation.deliveryFee > 0 ? (
            <div className="mt-6 border border-[#F5D6B8] bg-[#FFF8F0] px-4 py-3 text-sm text-[#7A3500]">
              Pay the Rapido delivery fee of Rs.{formatPrice(confirmation.deliveryFee)} directly to the rider.
            </div>
          ) : null}

          <a
            href={confirmation.ownerWhatsAppUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#25D366] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1EBE5D]"
          >
            <MessageCircle className="h-5 w-5" />
            Notify on WhatsApp
          </a>
          <Link
            href="/food/all"
            className="mt-3 flex min-h-12 w-full items-center justify-center rounded-lg border border-[#E9E9EB] px-5 py-3 text-sm font-bold text-[#1C1C1C] transition hover:border-[#E23744] hover:text-[#E23744]"
          >
            Back to menu
          </Link>
        </section>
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

        <div className="mb-8 mt-5 border-b border-[#E0E0E0] pb-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#E23744]">
            Ready to Eat
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#1C1C1C] sm:text-4xl">
            Complete your order
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#696969]">
            Choose when you need your food, confirm pickup or delivery, and securely complete payment.
          </p>
        </div>

        {items.length === 0 ? (
          <section className="mx-auto max-w-lg border border-dashed border-[#D8D8D8] bg-white px-6 py-12 text-center">
            <ShoppingBag className="mx-auto h-12 w-12 text-[#E23744]" />
            <h2 className="mt-5 text-xl font-bold text-[#1C1C1C]">Your cart is empty</h2>
            <p className="mt-2 text-sm text-[#696969]">Add dishes before starting checkout.</p>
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
                <SlotPicker whatsappNumber={WHATSAPP_NUMBER} onSelectionChange={setSelectedSlot} />
              </section>

              <section className="border border-[#E9E9EB] bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6">
                <SectionTitle
                  number="2"
                  title="Pickup or delivery"
                  description="Pick up for free or confirm your Rapido delivery location."
                />
                <DeliveryPicker onSelectionChange={setDeliverySelection} isOpen />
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
                      <div key={addOn.id} className="flex items-center justify-between gap-4 py-4">
                        <div>
                          <h3 className="text-sm font-bold text-[#1C1C1C]">{addOn.name}</h3>
                          <p className="mt-1 text-xs text-[#696969]">Rs.{addOn.price} each</p>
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
                              <span className="w-8 text-center text-sm font-bold">{quantity}</span>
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
                  description="We will use these details to confirm your order."
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="food-checkout-name" className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#696969]">
                      Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9A9A]" />
                      <input
                        id="food-checkout-name"
                        type="text"
                        autoComplete="name"
                        value={customerName}
                        onChange={(event) => setCustomerName(event.target.value)}
                        placeholder="Your name"
                        className="w-full rounded-lg border border-[#DADADA] bg-[#F8F8F8] py-3 pl-10 pr-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#E23744] focus:bg-white focus:ring-2 focus:ring-[#FFF1F2]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="food-checkout-phone" className="mb-2 block text-xs font-bold uppercase tracking-[0.12em] text-[#696969]">
                      Mobile number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9A9A]" />
                      <input
                        id="food-checkout-phone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel"
                        maxLength={10}
                        value={customerPhone}
                        onChange={(event) => setCustomerPhone(event.target.value.replace(/\D/g, ""))}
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
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#E23744]">Your order</p>
                    <h2 className="mt-1 text-xl font-bold text-[#1C1C1C]">Order summary</h2>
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
                          <p className="mt-1 text-xs text-[#E23744]">{item.variantLabel}</p>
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
                        <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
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
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E9E9EB] p-5">
                <OfferProgressBar store="food" />

                <div className="mt-5">
                  <label htmlFor="food-checkout-coupon" className="text-xs font-bold uppercase tracking-[0.12em] text-[#696969]">
                    Coupon code
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="food-checkout-coupon"
                      value={couponInput}
                      onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                      onKeyDown={(event) => event.key === "Enter" && applyCoupon()}
                      placeholder={FOOD_REWARD_COUPON_CODE}
                      className="min-w-0 flex-1 rounded-lg border border-[#DADADA] bg-[#F8F8F8] px-3 py-2.5 text-sm font-semibold uppercase outline-none focus:border-[#E23744]"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className="rounded-lg bg-[#1C1C1C] px-4 text-xs font-bold text-white transition hover:bg-[#E23744]"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError ? (
                    <p className="mt-2 text-xs text-[#D32F2F]">{couponError}</p>
                  ) : appliedCoupon ? (
                    <div className="mt-2 flex items-center justify-between text-xs font-semibold text-[#18864B]">
                      <span>Coupon applied. You save Rs.{formatPrice(couponDiscount)}.</span>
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

                {isRapido && deliverySelection.distanceKm !== null ? (
                  <fieldset className="mt-5 border-t border-[#EFEFEF] pt-5">
                    <legend className="text-xs font-bold uppercase tracking-[0.12em] text-[#696969]">
                      Payment option
                    </legend>
                    <div className="mt-3 space-y-2">
                      <label className={`flex cursor-pointer gap-3 border p-3 ${paymentOption === "food_only" ? "border-[#E23744] bg-[#FFF1F2]" : "border-[#E9E9EB]"}`}>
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
                              : `Pay Rs.${formatPrice(deliveryFee)} to the rider.`}
                          </span>
                        </span>
                      </label>
                      <label className={`flex cursor-pointer gap-3 border p-3 ${paymentOption === "full" ? "border-[#E23744] bg-[#FFF1F2]" : "border-[#E9E9EB]"}`}>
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
                            Includes food and delivery.
                          </span>
                        </span>
                      </label>
                    </div>
                  </fieldset>
                ) : null}

                <div className="mt-5 space-y-2 border-t border-dashed border-[#DADADA] pt-5 text-sm">
                  <div className="flex justify-between text-[#696969]">
                    <span>Item total</span>
                    <span className="font-semibold text-[#1C1C1C]">Rs.{formatPrice(totalPrice)}</span>
                  </div>
                  {couponDiscount > 0 ? (
                    <div className="flex justify-between font-semibold text-[#18864B]">
                      <span>{FOOD_REWARD_COUPON_CODE}</span>
                      <span>-Rs.{formatPrice(couponDiscount)}</span>
                    </div>
                  ) : null}
                  {totalPrice >= FOOD_FREE_LADDU_THRESHOLD ? (
                    <div className="flex justify-between font-semibold text-[#E23744]">
                      <span>Dry Fruit Laddu</span>
                      <span>FREE</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-[#696969]">
                    <span>Delivery</span>
                    <span className={`font-semibold ${deliverySelection.mode === "pickup" || freeDeliveryUnlocked ? "text-[#18864B]" : "text-[#1C1C1C]"}`}>
                      {deliverySelection.mode === "pickup" || freeDeliveryUnlocked
                        ? "FREE"
                        : `Rs.${formatPrice(deliveryFee)}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#EFEFEF] pt-3 text-base font-bold text-[#1C1C1C]">
                    <span>Total</span>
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
                  disabled={!canPay || isPaymentLoading}
                  className={`mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white transition active:scale-[0.99] ${
                    canPay && !isPaymentLoading
                      ? "bg-[#E23744] shadow-[0_8px_20px_rgba(226,55,68,0.22)] hover:bg-[#C62835]"
                      : "cursor-not-allowed bg-[#B9B9B9]"
                  }`}
                >
                  {isPaymentLoading
                    ? "Opening secure payment..."
                    : !selectedSlot
                      ? "Select a meal slot"
                      : !customerValid
                        ? "Enter your name and phone"
                        : deliverySelection.isTooFar
                          ? "Delivery is unavailable here"
                          : isRapido && !deliverySelection.isConfirmed
                            ? "Confirm your location"
                            : `Pay Rs.${formatPrice(chargeNow)} and place order`}
                </button>

                <a
                  href={buildWhatsAppMessage()}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#25D366] px-4 py-3 text-sm font-bold text-[#1A9D4C] transition hover:bg-[#F0FFF5]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Order via WhatsApp instead
                </a>

                <Link
                  href="/food/all"
                  className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E9E9EB] px-4 py-3 text-sm font-semibold text-[#696969] transition hover:border-[#E23744] hover:text-[#E23744]"
                >
                  Add more items
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
