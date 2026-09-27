"use client";

import { useState } from "react";
import Link from "next/link";
import { X, User, Phone, CheckCircle, MessageCircle } from "lucide-react";
import { FOOD_ADD_ONS, getAddOnCartItem, useFoodCart } from "@/lib/food/cart";
import { SlotPicker, type SlotSelection } from "@/components/food/SlotPicker";
import { DeliveryPicker, type DeliverySelection } from "@/components/food/DeliveryPicker";
import { bookSlot } from "@/lib/food/slots";
import { openFoodOrderCheckout } from "@/lib/food/razorpay-checkout";
import { buildFoodOrderWhatsAppUrl, type FoodOrderNotifyParams } from "@/lib/food/whatsapp-notify";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import {
  FOOD_COUPON_THRESHOLD,
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_LADDU_THRESHOLD,
  FOOD_REWARD_COUPON_CODE,
  FOOD_REWARD_MAX_DISCOUNT,
} from "@/lib/food/rewards";

const WHATSAPP_NUMBER =
  typeof window !== "undefined"
    ? (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392")
    : "918978298392";

export function CartSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { items, totalCount, totalPrice, addItem, removeOne, removeItem, incrementQuantity, clearCart } =
    useFoodCart();

  const [selectedSlot, setSelectedSlot] = useState<SlotSelection | null>(null);
  const [deliverySelection, setDeliverySelection] = useState<DeliverySelection>({
    mode: "pickup",
    fee: 0,
    distanceKm: null,
    coordinates: null,
    isConfirmed: true,  // pickup is always confirmed
    isTooFar: false,
  });

  // Stored after payment succeeds — used for WhatsApp notify
  const [ownerWaUrl, setOwnerWaUrl] = useState<string | null>(null);

  // Customer info
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Payment option (only relevant for rapido delivery)
  // "food_only" = pay food now, delivery COD | "full" = pay everything now
  const [paymentOption, setPaymentOption] = useState<"food_only" | "full">("food_only");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");

  // UI state
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [confirmedOrderId, setConfirmedOrderId] = useState<number | null>(null);

  const foodItems = items.filter((item) => !item.id.startsWith("addon--"));
  const addOnItems = items.filter((item) => item.id.startsWith("addon--"));
  const addOnsSubtotal = addOnItems.reduce((sum, item) => sum + item.itemPrice * item.quantity, 0);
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

  const applyCoupon = () => {
    const normalized = couponInput.trim().toUpperCase();
    if (normalized !== FOOD_REWARD_COUPON_CODE) {
      setCouponError("Enter a valid coupon code.");
      setAppliedCoupon(null);
      return;
    }
    if (!couponEligible) {
      setCouponError(`Add Rs.${Math.ceil(FOOD_COUPON_THRESHOLD - totalPrice)} more to unlock this coupon.`);
      setAppliedCoupon(null);
      return;
    }
    setCouponError("");
    setAppliedCoupon(normalized);
  };

  const slotLabel = selectedSlot
    ? `${selectedSlot.meal === "lunch" ? "Lunch" : "Dinner"} · ${selectedSlot.dateLabel}`
    : "Choose slot";

  const deliveryLabel =
    deliverySelection.mode === "pickup"
      ? "Self pickup"
      : `Rapido${deliverySelection.distanceKm ? ` · ${deliverySelection.distanceKm} km` : ""}`;

  // Validation
  const phoneValid = /^\d{10}$/.test(customerPhone);
  const customerValid = customerName.trim().length > 0 && phoneValid;
  const deliveryConfirmed = deliverySelection.isConfirmed && !deliverySelection.isTooFar;
  const canPay =
    selectedSlot !== null &&
    customerValid &&
    deliveryConfirmed &&
    items.length > 0;

  const buildWhatsAppMessage = () => {
    const lines = items.map(({ dish, variantLabel, addOns, customization, quantity, itemPrice }) => {
      let name = dish.name;
      if (variantLabel) name += ` (${variantLabel})`;
      let detail = "";
      if (addOns && addOns.length > 0) detail += `\n  + ${addOns.map((a) => a.name).join(", ")}`;
      if (customization) detail += `\n  Note: ${customization}`;
      return `• ${name} × ${quantity} = ₹${itemPrice * quantity}${detail}`;
    });

    const slotLine = selectedSlot
      ? `*Delivery Slot:* ${selectedSlot.meal === "lunch" ? "🌞 Lunch" : "🌙 Dinner"} — ${selectedSlot.dateLabel}`
      : "*Delivery Slot:* Not selected — please confirm via chat";

    let deliveryText = "*Delivery Mode:* Self Pickup";
    if (deliverySelection.mode === "delivery") {
      deliveryText = `*Delivery Mode:* Rapido Delivery (${deliverySelection.distanceKm} km)\n*Delivery Fee:* Rs.${deliveryFee}`;
      if (deliverySelection.coordinates) {
        deliveryText += `\n*Map Location:* https://maps.google.com/?q=${deliverySelection.coordinates.lat},${deliverySelection.coordinates.lon}`;
      }
    }

    const msg = [
      "Hi! I'd like to place a Ready to Eat order 🍛",
      "",
      slotLine,
      "",
      deliveryText,
      "",
      "*My Order:*",
      ...lines,
      ...(totalPrice >= FOOD_FREE_LADDU_THRESHOLD
        ? ["", "*Unlocked:* Free Dry Fruit Laddu"]
        : []),
      ...(couponDiscount > 0
        ? [`*Coupon ${FOOD_REWARD_COUPON_CODE}:* -Rs.${couponDiscount}`]
        : []),
      ...(freeDeliveryUnlocked ? ["*Delivery reward:* Free within 5 km"] : []),
      "",
      `*Total to Pay: ₹${finalTotal}*`,
      "",
      "Please confirm availability and delivery time. Thank you!",
    ].join("\n");

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  };

  const handlePayNow = async () => {
    if (!selectedSlot || !canPay) return;
    setIsPaymentLoading(true);
    setPaymentError(null);

    bookSlot(selectedSlot.dateStr, selectedSlot.meal);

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
      items: items.map((i) => ({
        id: i.id,
        name: i.dish.name,
        price: i.itemPrice,
        quantity: i.quantity,
        variantLabel: i.variantLabel,
        category: i.dish.category,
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
        // Build owner WhatsApp notification URL before clearing cart
        const notifyParams: FoodOrderNotifyParams = {
          orderId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          slot: { meal: selectedSlot!.meal, dateLabel: selectedSlot!.dateLabel },
          deliveryMode: delivery.mode,
          coordinates: delivery.mode === "rapido" ? { lat: delivery.lat, lon: delivery.lon } : null,
          items: items.map((i) => ({ name: i.dish.name, quantity: i.quantity, itemPrice: i.itemPrice })),
          subtotal: discountedSubtotal,
          deliveryFee,
          paymentOption: effectivePaymentOption,
          amountPaid: chargeNow,
        };
        setOwnerWaUrl(buildFoodOrderWhatsAppUrl(notifyParams));
        setConfirmedOrderId(orderId);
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

  // ── Confirmed screen ──────────────────────────────────────────────────────────
  if (confirmedOrderId !== null) {
    return (
      <>
        <div
          onClick={onClose}
          className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
        />
        <aside
          className={`fixed right-0 top-0 z-50 flex h-full w-80 flex-col bg-[#F8F8F8] shadow-2xl transition-transform duration-300 ease-in-out md:w-96 ${isOpen ? "translate-x-0" : "translate-x-full"}`}
        >
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
            <CheckCircle className="h-20 w-20 text-[#25D366]" />
              <div>
              <h2 className="text-2xl font-bold text-[#1C1C1C]">Order Placed! 🎉</h2>
              <p className="mt-2 text-sm text-[#696969]">
                Order #{confirmedOrderId} confirmed. Tap below to notify us on WhatsApp!
              </p>
            </div>

            {/* Owner WhatsApp notification — primary CTA */}
            {ownerWaUrl && (
              <a
                href={ownerWaUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#25D366] py-4 text-sm font-bold text-white shadow-lg shadow-[#25D366]/30 transition hover:bg-[#1eb558] active:scale-95"
              >
                <MessageCircle className="h-5 w-5" />
                Notify Bhagi&apos;s Kitchen on WhatsApp
              </a>
            )}

            {/* Delivery COD reminder */}
            {isRapido && paymentOption === "food_only" && (
              <div className="rounded-xl border border-[#FFE0B2] bg-[#FFF8F0] px-4 py-3 text-sm text-[#7A3500]">
                <p className="font-semibold">Delivery fee: ₹{deliveryFee}</p>
                <p className="mt-1 text-xs text-[#A05000]">Pay cash to the Rapido rider on delivery.</p>
              </div>
            )}

            <p className="text-[11px] text-center text-[#9A9A9A]">
              We&apos;ll send a WhatsApp confirmation to you shortly after reviewing your order.
            </p>

            <button
              onClick={onClose}
              className="w-full rounded-lg border border-[#E9E9EB] py-3 text-sm font-bold text-[#696969] transition hover:border-[#E23744] hover:text-[#E23744]"
            >
              Back to Menu
            </button>
          </div>
        </aside>
      </>
    );
  }

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-80 flex-col bg-[#F8F8F8] shadow-2xl transition-transform duration-300 ease-in-out will-change-transform md:w-96 ${isOpen ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Header */}
        <div className="border-b border-[#E9E9EB] bg-white px-5 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#1C1C1C]">Today&apos;s Order</h2>
              <p className="mt-0.5 text-xs font-medium text-[#696969]">
                {foodItems.length} dish type{foodItems.length !== 1 ? "s" : ""} · {totalCount}{" "}
                item{totalCount !== 1 ? "s" : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#9A9A9A] transition hover:bg-[#FFF1F2] hover:text-[#1C1C1C]"
              aria-label="Close cart"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-[#E9E9EB] bg-[#FFF8F0] px-3 py-2">
              <p className="font-semibold uppercase tracking-[0.14em] text-[#A65F18]">Slot</p>
              <p className="mt-1 truncate font-bold text-[#1C1C1C]">{slotLabel}</p>
            </div>
            <div className="rounded-xl border border-[#E9E9EB] bg-[#FFF8F0] px-3 py-2">
              <p className="font-semibold uppercase tracking-[0.14em] text-[#A65F18]">Mode</p>
              <p className="mt-1 truncate font-bold text-[#1C1C1C]">{deliveryLabel}</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 border-b border-[#F2E7DA] bg-[#FFF7ED] px-5 py-2.5 text-xs text-[#7A3500]">
          <span className="text-base">⚡</span>
          <span>
            <strong>Same-day delivery</strong> — Order by <strong>11 AM for lunch</strong> ·{" "}
            <strong>6 PM for dinner</strong>
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="px-3 py-3">
            <OfferProgressBar store="food" />
          </div>
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
              <div className="text-6xl">🍽️</div>
              <div>
                <p className="text-base font-bold text-[#1C1C1C]">Your plate is empty 😢</p>
                <p className="mt-1 text-sm text-[#9A9A9A]">Add dishes from the menu to get started</p>
              </div>
              <Link
                href="/food/all"
                onClick={onClose}
                className="mt-2 rounded-lg bg-[#E23744] px-6 py-2.5 text-sm font-bold text-white shadow transition hover:bg-[#C62835] active:scale-95"
              >
                Browse Menu
              </Link>
            </div>
          ) : (
            <div>
              {/* Food items */}
              <div className="space-y-3 px-5 py-4">
                {foodItems.map(({ id, dish, variantLabel, addOns, customization, quantity, itemPrice }) => (
                  <div key={id} className="flex gap-3 rounded-2xl border border-[#E9E9EB] bg-[#F8F8F8] p-4">
                    <div
                      className={`h-12 w-12 shrink-0 rounded-2xl bg-gradient-to-br ${dish.gradient} flex items-center justify-center text-2xl`}
                    >
                      {dish.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9A9A9A]">
                        {dish.category}
                      </p>
                      <p className="text-sm font-semibold text-[#1C1C1C]">
                        {dish.name}
                        {variantLabel && (
                          <span className="ml-1 text-xs text-[#E23744]">({variantLabel})</span>
                        )}
                      </p>
                      {addOns && addOns.length > 0 && (
                        <p className="mt-0.5 text-[10px] leading-tight text-[#696969]">
                          <span className="font-semibold text-[#1C1C1C]">Add-ons:</span>{" "}
                          {addOns.map((a) => a.name).join(", ")}
                        </p>
                      )}
                      {customization && (
                        <p className="mt-0.5 text-[10px] leading-tight text-[#696969] italic">
                          &quot;{customization}&quot;
                        </p>
                      )}
                      <p className="mt-1 text-xs text-[#9A9A9A]">₹{itemPrice} each</p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <button
                        type="button"
                        onClick={() => removeItem(id)}
                        className="mb-1 text-xs font-semibold text-[#9A9A9A] transition hover:text-[#1C1C1C]"
                      >
                        Remove
                      </button>
                      <p className="text-sm font-bold text-[#1C1C1C]">₹{itemPrice * quantity}</p>
                      <div className="mt-2 inline-flex items-center rounded-full border border-[#D4E8DA] bg-white">
                        <button onClick={() => removeOne(id)} className="px-3 py-1 text-sm font-bold text-[#E23744]">
                          −
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-[#1C1C1C]">
                          {quantity}
                        </span>
                        <button onClick={() => incrementQuantity(id)} className="px-3 py-1 text-sm font-bold text-[#E23744]">
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add-ons */}
              <div className="px-5 pb-4">
                <div className="rounded-2xl border border-[#E9E9EB] bg-white p-4">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[10px] font-bold uppercase tracking-wider text-[#696969]">
                        Add-ons
                      </h3>
                      <p className="mt-1 text-[11px] text-[#9A9A9A]">Raita and sides for this order.</p>
                    </div>
                    <p className="text-sm font-bold text-[#1C1C1C]">Rs. {addOnsSubtotal}</p>
                  </div>
                  <div className="space-y-2">
                    {FOOD_ADD_ONS.map((addOn) => {
                      const qty = getAddOnQuantity(addOn.id);
                      const cartId = `addon--${addOn.id}`;
                      return (
                        <div
                          key={addOn.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[#F5F5F6] bg-[#FFFDF8] px-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1C1C1C]">{addOn.name}</p>
                            <p className="mt-0.5 text-xs text-[#9A9A9A]">Rs. {addOn.price} each</p>
                          </div>
                          {qty > 0 ? (
                            <div className="flex shrink-0 items-center gap-2">
                              <p className="hidden text-sm font-bold text-[#1C1C1C] sm:block">
                                Rs. {addOn.price * qty}
                              </p>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => removeOne(cartId)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full border border-[#E23744] text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                                >
                                  -
                                </button>
                                <span className="w-5 text-center text-xs font-bold text-[#1C1C1C]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => incrementQuantity(cartId)}
                                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E23744] text-xs font-bold text-white transition hover:bg-[#C62835]"
                                >
                                  +
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeItem(cartId)}
                                aria-label={`Remove ${addOn.name}`}
                                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFF1F2] text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addItem(getAddOnCartItem(addOn))}
                              className="shrink-0 rounded-full border border-[#E23744] px-4 py-1.5 text-xs font-bold text-[#E23744] transition hover:bg-[#E23744] hover:text-white"
                            >
                              Add
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bill + CTA */}
              <div className="border-t border-[#F5F5F6] bg-white px-5 pb-8 pt-4">
                <div className="mb-4">
                  <label
                    htmlFor="food-coupon"
                    className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#696969]"
                  >
                    Coupon code
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      id="food-coupon"
                      value={couponInput}
                      onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                      placeholder={FOOD_REWARD_COUPON_CODE}
                      className="min-w-0 flex-1 rounded-lg border border-[#E9E9EB] bg-[#F8F8F8] px-3 py-2.5 text-sm font-semibold uppercase text-[#1C1C1C] outline-none focus:border-[#E23744]"
                    />
                    <button
                      type="button"
                      onClick={applyCoupon}
                      className="rounded-lg bg-[#E23744] px-4 text-xs font-bold text-white transition hover:bg-[#C62835]"
                    >
                      Apply
                    </button>
                  </div>
                  {couponError ? (
                    <p className="mt-2 text-xs text-[#D32F2F]">{couponError}</p>
                  ) : appliedCoupon ? (
                    <p className="mt-2 text-xs font-semibold text-[#E23744]">
                      Coupon applied. You save Rs.{couponDiscount}.
                    </p>
                  ) : null}
                </div>

                {/* Bill summary */}
                <div className="mb-4 rounded-lg bg-[#F8F8F8] p-4">
                  <h3 className="mb-3 text-[10px] font-bold uppercase tracking-wider text-[#696969]">
                    Bill Summary
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-[#1C1C1C]">
                      <span>Item Total</span>
                      <span className="font-semibold">Rs.{totalPrice}</span>
                    </div>
                    {couponDiscount > 0 ? (
                      <div className="flex justify-between font-semibold text-[#E23744]">
                        <span>{FOOD_REWARD_COUPON_CODE}</span>
                        <span>-Rs.{couponDiscount}</span>
                      </div>
                    ) : null}
                    {totalPrice >= FOOD_FREE_LADDU_THRESHOLD ? (
                      <div className="flex justify-between font-semibold text-[#D32F2F]">
                        <span>Dry Fruit Laddu</span>
                        <span>FREE</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between text-[#9A9A9A]">
                      <span>
                        Delivery{" "}
                        {deliverySelection.mode === "delivery" && deliverySelection.distanceKm && (
                          <span className="text-xs">({deliverySelection.distanceKm} km)</span>
                        )}
                      </span>
                      {deliverySelection.mode === "pickup" || freeDeliveryUnlocked ? (
                        <span className="font-semibold text-green-600">FREE</span>
                      ) : (
                        <span className="font-semibold">Rs.{deliveryFee}</span>
                      )}
                    </div>
                    <div className="mt-2 flex justify-between border-t border-dashed border-[#E9E9EB] pt-2 font-bold text-[#1C1C1C]">
                      <span>Total</span>
                      <span>Rs.{finalTotal}</span>
                    </div>
                  </div>
                </div>

                {/* Slot + Delivery pickers */}
                <div className="space-y-4 mb-4">
                  <SlotPicker whatsappNumber={WHATSAPP_NUMBER} onSelectionChange={setSelectedSlot} />
                  <DeliveryPicker onSelectionChange={setDeliverySelection} isOpen={isOpen} />
                </div>

                {/* Customer info */}
                <div className="mb-4 rounded-2xl border border-[#E9E9EB] bg-white p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#696969]">Your Details</p>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9A9A]" />
                    <input
                      id="food-cart-customer-name"
                      type="text"
                      placeholder="Your name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full rounded-lg border border-[#E9E9EB] bg-[#F8F8F8] py-2.5 pl-9 pr-3 text-sm text-[#1C1C1C] placeholder-[#9A9A9A] outline-none focus:border-[#E23744] focus:ring-1 focus:ring-[#E23744]"
                    />
                  </div>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A9A9A]" />
                    <input
                      id="food-cart-customer-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="10-digit mobile number"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, ""))}
                      className="w-full rounded-lg border border-[#E9E9EB] bg-[#F8F8F8] py-2.5 pl-9 pr-3 text-sm text-[#1C1C1C] placeholder-[#9A9A9A] outline-none focus:border-[#E23744] focus:ring-1 focus:ring-[#E23744]"
                    />
                  </div>
                  {customerPhone.length > 0 && !phoneValid && (
                    <p className="text-xs text-[#D32F2F]">Enter a valid 10-digit mobile number</p>
                  )}
                </div>

                {/* Payment option (rapido only) */}
                {isRapido && deliverySelection.distanceKm !== null && (
                  <div className="mb-4 rounded-2xl border border-[#E9E9EB] bg-white p-4 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#696969]">Payment Option</p>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3 transition ${paymentOption === "food_only" ? "border-[#E23744] bg-[#FFF1F2]" : "border-[#E9E9EB]"}`}
                    >
                      <input
                        type="radio"
                        name="payment-option"
                        value="food_only"
                        checked={paymentOption === "food_only"}
                        onChange={() => setPaymentOption("food_only")}
                        className="mt-0.5 accent-[#E23744]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#1C1C1C]">
                          Pay food now — ₹{discountedSubtotal}
                        </p>
                        <p className="mt-0.5 text-xs text-[#696969]">
                          {freeDeliveryUnlocked
                            ? "Free delivery unlocked"
                            : `Pay delivery fee ₹${deliveryFee} cash to rider on arrival`}
                        </p>
                      </div>
                    </label>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-3 transition ${paymentOption === "full" ? "border-[#E23744] bg-[#FFF1F2]" : "border-[#E9E9EB]"}`}
                    >
                      <input
                        type="radio"
                        name="payment-option"
                        value="full"
                        checked={paymentOption === "full"}
                        onChange={() => setPaymentOption("full")}
                        className="mt-0.5 accent-[#E23744]"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#1C1C1C]">
                          Pay everything now — ₹{finalTotal}
                        </p>
                        <p className="mt-0.5 text-xs text-[#696969]">
                          Food ₹{discountedSubtotal} + delivery ₹{deliveryFee}
                        </p>
                      </div>
                    </label>
                  </div>
                )}

                {/* Error */}
                {paymentError && (
                  <div className="mb-4 rounded-lg border border-[#D32F2F] bg-[#FAEEE8] px-4 py-3 text-xs text-[#D32F2F]">
                    {paymentError}
                  </div>
                )}

                {/* Pay via Razorpay — primary CTA */}
                <button
                  type="button"
                  id="food-cart-pay-button"
                  onClick={handlePayNow}
                  disabled={!canPay || isPaymentLoading}
                  className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-bold text-white shadow-lg transition active:scale-[0.98] ${
                    canPay && !isPaymentLoading
                      ? "bg-[#E23744] shadow-[#E23744]/30 hover:bg-[#C62835]"
                      : "cursor-not-allowed bg-[#B0B0B0] shadow-none"
                  }`}
                >
                  {isPaymentLoading ? (
                    <span className="flex items-center gap-2">
                      <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      Opening payment…
                    </span>
                  ) : !selectedSlot ? (
                    "Select a slot to continue"
                  ) : !customerValid ? (
                    "Enter your name & phone"
                  ) : deliverySelection.isTooFar ? (
                    "Delivery not available — too far"
                  ) : isRapido && !deliverySelection.isConfirmed ? (
                    "Confirm your location first"
                  ) : (
                    `Pay ₹${chargeNow} · Confirm Order`
                  )}
                </button>

                {/* WhatsApp fallback */}
                <a
                  href={buildWhatsAppMessage()}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#25D366] py-3 text-sm font-semibold text-[#25D366] transition hover:bg-[#25D366] hover:text-white"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.554 4.104 1.523 5.83L.057 23.886a.5.5 0 0 0 .606.61l6.198-1.42A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 0 1-5.026-1.38l-.36-.214-3.732.855.883-3.62-.235-.373A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
                  </svg>
                  Order via WhatsApp instead
                </a>

                <button
                  onClick={onClose}
                  className="mt-3 w-full rounded-lg border border-[#E9E9EB] py-3 text-sm font-semibold text-[#696969] transition hover:border-[#E23744] hover:text-[#E23744]"
                >
                  + Add More Items
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
