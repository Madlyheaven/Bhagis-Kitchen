"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import {
  DeliveryPicker,
  type DeliverySelection,
} from "@/components/food/DeliveryPicker";
import { SlotPicker, type SlotSelection } from "@/components/food/SlotPicker";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { useFoodCart } from "@/lib/food/cart";
import { openFoodOrderCheckout } from "@/lib/food/razorpay-checkout";
import { FOOD_DELIVERY_ESTIMATE_NOTICE } from "@/lib/food/order-config";
import {
  FOOD_FREE_DELIVERY_RADIUS_KM,
  FOOD_FREE_DELIVERY_THRESHOLD,
  FOOD_FREE_CHOCOLATE_THRESHOLD,
} from "@/lib/food/rewards";
import { clearFoodCheckoutAttempt, getFoodCheckoutAttempt } from "@/lib/food/checkout-attempt";
import { getFoodCheckoutIssues, type CheckoutValidationField } from "@/features/food-checkout/validation";
import {
  buildFoodOrderWhatsAppUrl,
  type FoodOrderNotifyParams,
} from "@/lib/food/whatsapp-notify";
import { CheckoutSectionTitle as SectionTitle } from "@/features/food-checkout/components/CheckoutSectionTitle";
import { FoodOrderConfirmationView } from "@/features/food-checkout/components/FoodOrderConfirmationView";
import { saveCustomerOrderAccess } from "@/lib/my-orders-storage";
import {
  FoodAddOnsSection,
  FoodCustomerDetailsSection,
} from "@/features/food-checkout/components/CheckoutDetailsSections";
import { RewardWalletPanel } from "@/features/food-checkout/components/RewardWalletPanel";
import {
  FOOD_REWARD_WALLET_STORAGE,
  type FoodOrderConfirmation,
  type FoodPaymentOption,
  type RewardWallet,
} from "@/features/food-checkout/types";
import { formatIndianAmount as formatPrice } from "@/lib/formatters/currency";
import {
  CouponCelebration,
  useCouponCelebration,
} from "@/components/ui/CouponCelebration";

const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "918978298392";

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
    useState<FoodPaymentOption>("food_only");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [appliedCouponType, setAppliedCouponType] = useState<string | null>(
    null,
  );
  const [couponError, setCouponError] = useState("");
  const [isCouponChecking, setIsCouponChecking] = useState(false);
  const {
    open: showCouponCelebration,
    message: couponCelebrationMessage,
    sequence: couponCelebrationSequence,
    celebrateCoupon,
    dismissCouponCelebration,
  } = useCouponCelebration();
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [checkoutValidationField, setCheckoutValidationField] =
    useState<CheckoutValidationField | null>(null);
  const [confirmation, setConfirmation] =
    useState<FoodOrderConfirmation | null>(null);
  const [showRewardModal, setShowRewardModal] = useState(false);
  const [couponCopied, setCouponCopied] = useState(false);
  const [rewardWallet, setRewardWallet] = useState<RewardWallet | null>(null);
  const paymentInFlightRef = useRef(false);
  const [slotRefreshKey, setSlotRefreshKey] = useState(0);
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
        const token = window.localStorage.getItem(
          FOOD_REWARD_WALLET_STORAGE.token,
        );
        const tokenPhone = window.localStorage.getItem(
          FOOD_REWARD_WALLET_STORAGE.phone,
        );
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
  const deliveryConfirmed =
    deliverySelection.mode !== null &&
    deliverySelection.isConfirmed &&
    !deliverySelection.isTooFar;
  const checkoutIssues = getFoodCheckoutIssues({
    slotSelected: selectedSlot !== null,
    deliveryConfirmed,
    name: customerName,
    phone: customerPhone,
  });
  const hasRequiredCheckoutDetails = checkoutIssues.length === 0 && foodItems.length > 0;

  const clearCheckoutValidationField = useCallback(
    (field: CheckoutValidationField) => {
      setCheckoutValidationField((current) =>
        current === field ? null : current,
      );
    },
    [],
  );

  const handleSlotSelectionChange = useCallback(
    (selection: SlotSelection | null) => {
      setSelectedSlot(selection);
      if (selection) clearCheckoutValidationField("slot");
    },
    [clearCheckoutValidationField],
  );

  const handleDeliverySelectionChange = useCallback(
    (selection: DeliverySelection) => {
      setDeliverySelection(selection);
      if (
        selection.mode !== null &&
        selection.isConfirmed &&
        !selection.isTooFar
      ) {
        clearCheckoutValidationField("delivery");
      }
    },
    [clearCheckoutValidationField],
  );

  const focusCheckoutField = (field: CheckoutValidationField) => {
    window.requestAnimationFrame(() => {
      let target: HTMLElement | null = null;

      if (field === "slot") {
        target = document.getElementById("food-checkout-slot-control");
      } else if (field === "delivery") {
        target =
          deliverySelection.mode === null
            ? document.querySelector<HTMLElement>(
                '[data-checkout-focus="delivery-mode"]',
              )
            : document.getElementById("food-checkout-confirm-location") ??
              document.getElementById("delivery-location-search");
      } else {
        target = document.getElementById(`food-checkout-${field}`);
      }

      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.focus({ preventScroll: true });
    });
  };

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
      celebrateCoupon(
        `Coupon verified. You now save Rs.${formatPrice(
          result.rewardType === "LOYALTY_500"
            ? Math.min(500, totalPrice)
            : Math.min(100, totalPrice * 0.5),
        )} on this order.`,
      );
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

  const handlePayNow = async () => {
    if (paymentInFlightRef.current) return;
    const firstInvalidField = checkoutIssues[0]?.field ?? null;

    if (firstInvalidField) {
      setCheckoutValidationField(firstInvalidField);
      setPaymentError(null);
      focusCheckoutField(firstInvalidField);
      return;
    }

    if (foodItems.length === 0) {
      setPaymentError("Add at least one dish before placing the order.");
      return;
    }

    setCheckoutValidationField(null);
    if (
      !selectedSlot ||
      !hasRequiredCheckoutDetails ||
      deliverySelection.mode === null
    ) {
      return;
    }
    paymentInFlightRef.current = true;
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

    const checkoutPayload = {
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
      couponCode: activeCoupon ?? undefined,
    };

    try {
      const idempotencyKey = await getFoodCheckoutAttempt(checkoutPayload);
      await openFoodOrderCheckout({
        ...checkoutPayload,
        idempotencyKey,
        onSuccess: (paymentSummary) => {
          clearFoodCheckoutAttempt();
          if (paymentSummary.rewardWallet) {
            setRewardWallet(paymentSummary.rewardWallet);
          }
          if (paymentSummary.rewardWalletToken) {
            window.localStorage.setItem(
              FOOD_REWARD_WALLET_STORAGE.token,
              paymentSummary.rewardWalletToken,
            );
            window.localStorage.setItem(
              FOOD_REWARD_WALLET_STORAGE.phone,
              customerPhone.trim(),
            );
          }
          if (paymentSummary.customerOrdersToken) {
            saveCustomerOrderAccess(
              customerPhone.trim(),
              paymentSummary.customerOrdersToken,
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
          paymentInFlightRef.current = false;
          setIsPaymentLoading(false);
        },
        onError: (message, code) => {
          if (code === "SLOT_UNAVAILABLE") {
            setSelectedSlot(null);
            setSlotRefreshKey((value) => value + 1);
          }
          setPaymentError(message);
          paymentInFlightRef.current = false;
          setIsPaymentLoading(false);
        },
        onDismiss: () => {
          paymentInFlightRef.current = false;
          setIsPaymentLoading(false);
        },
      });
    } catch {
      paymentInFlightRef.current = false;
      setIsPaymentLoading(false);
      setPaymentError("Could not open secure payment. Please try again.");
    }
  };

  if (confirmation) {
    return (
      <FoodOrderConfirmationView
        confirmation={confirmation}
        couponCopied={couponCopied}
        showRewardModal={showRewardModal}
        onCopyRewardCoupon={copyRewardCoupon}
        onCloseRewardModal={() => setShowRewardModal(false)}
      />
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
              <section
                id="food-checkout-slot-section"
                className={`border bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6 ${
                  checkoutValidationField === "slot"
                    ? "border-[#E23744]"
                    : "border-[#E9E9EB]"
                }`}
              >
                <SectionTitle
                  number="1"
                  title="Choose your meal time"
                  description="Reserve an available lunch or dinner slot."
                />
                <SlotPicker
                  refreshKey={slotRefreshKey}
                  onSelectionChange={handleSlotSelectionChange}
                />
                {checkoutValidationField === "slot" ? (
                  <p
                    id="food-checkout-slot-error"
                    role="alert"
                    className="mt-3 text-xs font-semibold text-[#D32F2F]"
                  >
                    Choose an available lunch or dinner slot.
                  </p>
                ) : null}
              </section>

              <section
                id="food-checkout-delivery-section"
                className={`border bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6 ${
                  checkoutValidationField === "delivery"
                    ? "border-[#E23744]"
                    : "border-[#E9E9EB]"
                }`}
              >
                <SectionTitle
                  number="2"
                  title="Pickup or door delivery"
                  description="Pick up for free or confirm your door delivery location."
                />
                <DeliveryPicker
                  onSelectionChange={handleDeliverySelectionChange}
                />
                {checkoutValidationField === "delivery" ? (
                  <p
                    id="food-checkout-delivery-error"
                    role="alert"
                    className="mt-3 text-xs font-semibold text-[#D32F2F]"
                  >
                    Choose pickup or confirm your door-delivery location.
                  </p>
                ) : null}
              </section>

              <FoodAddOnsSection
                addOnsSubtotal={addOnsSubtotal}
                getQuantity={getAddOnQuantity}
                onAdd={addItem}
                onRemoveOne={removeOne}
                onIncrement={incrementQuantity}
                onRemove={removeItem}
              />
              <FoodCustomerDetailsSection
                customerName={customerName}
                customerPhone={customerPhone}
                phoneValid={phoneValid}
                validationError={checkoutValidationField}
                onNameChange={(name) => {
                  setCustomerName(name);
                  if (name.trim()) clearCheckoutValidationField("name");
                }}
                onPhoneChange={(phone) => {
                  setCustomerPhone(phone);
                  if (/^\d{10}$/.test(phone)) {
                    clearCheckoutValidationField("phone");
                  }
                }}
              />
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

                <RewardWalletPanel
                  wallet={rewardWallet}
                  onSelectCoupon={setCouponInput}
                />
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
                          dismissCouponCelebration();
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
                  <div role="alert" className="mt-4 border border-[#E23744] bg-[#FFF1F2] px-3 py-3 text-xs leading-5 text-[#C62835]">
                    {paymentError}
                  </div>
                ) : null}

                {foodItems.length === 0 ? (
                  <p className="mt-4 text-xs font-semibold text-[#D32F2F]">
                    Add at least one dish before placing the order.
                  </p>
                ) : null}

                {checkoutIssues.length > 0 && (
                  <div className="mt-4 rounded-xl border border-[#F1D8D1] bg-[#FFFAF7] p-3">
                    <p className="text-xs font-bold text-[#805443]">A few little details before we cook</p>
                    <ul className="mt-2 space-y-1.5">
                      {checkoutIssues.map((issue) => <li key={issue.field}>
                        <button type="button" onClick={() => { setCheckoutValidationField(issue.field); focusCheckoutField(issue.field); }} className="text-left text-xs leading-5 text-[#9D4B3B] underline decoration-[#D6AEA1] underline-offset-2">{issue.message}</button>
                      </li>)}
                    </ul>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePayNow}
                  disabled={isPaymentLoading}
                  className={`mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-bold text-white transition active:scale-[0.99] ${
                    !isPaymentLoading
                      ? "bg-[#E23744] shadow-[0_8px_20px_rgba(226,55,68,0.22)] hover:bg-[#C62835]"
                      : "cursor-wait bg-[#B9B9B9]"
                  }`}
                >
                  {isPaymentLoading
                    ? "Opening secure payment..."
                    : `Pay Rs.${formatPrice(chargeNow)} and place order`}
                </button>

                {!hasRequiredCheckoutDetails ? (
                  <p className="mt-2 text-center text-[11px] font-medium leading-5 text-[#7A7A7A]">
                    Tap Pay and we will take you to the first missing detail.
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

                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi Bhagi! I need a little help with my meal checkout.")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#25D366] px-4 py-3 text-sm font-bold text-[#1A9D4C] transition hover:bg-[#F0FFF5]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Need a hand? Chat with Bhagi
                  </a>
              </div>
            </aside>
          </div>
        )}
      </div>
      <CouponCelebration
        open={showCouponCelebration}
        sequence={couponCelebrationSequence}
        couponCode={activeCoupon}
        message={couponCelebrationMessage}
        theme="food"
        onClose={dismissCouponCelebration}
      />
    </main>
  );
}
