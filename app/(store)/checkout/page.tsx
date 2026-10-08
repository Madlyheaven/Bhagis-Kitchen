"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { useCart } from "@/components/store/CartProvider";
import { ShoppingBag, X, Tag, Truck, Info, Check, Loader2 } from "lucide-react";
import {
  applyShippingCoupon,
  ALL_COUPONS,
  FIRSTBUY_THRESHOLD,
  isEligibleForFreeShipping,
} from "@/lib/services/shipping-fees";
import { OfferProgressBar } from "@/components/store/OfferProgressBar";
import { calculateTotalWeightKg } from "@/lib/product-weights";
import { usePincodeAutofill } from "@/hooks/usePincodeAutofill";

// ── Razorpay global type ──────────────────────────────────────────────────────
declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Razorpay: any;
  }
}

const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam",
  "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry",
  "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

const CHECKOUT_FORM_STORAGE_KEY = "bhagis_checkout_form";

const defaultCheckoutForm = {
  firstName: "",
  lastName: "",
  mobile: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  pincode: "",
  state: "",
};

type CheckoutForm = typeof defaultCheckoutForm;

type FirstBuyEligibilityState = {
  phone: string;
  status: "idle" | "checking" | "eligible" | "ineligible" | "error";
  message: string;
};

function getStoredCheckoutForm(): CheckoutForm {
  if (typeof window === "undefined") return defaultCheckoutForm;
  try {
    const stored = window.sessionStorage.getItem(CHECKOUT_FORM_STORAGE_KEY);
    return stored ? { ...defaultCheckoutForm, ...JSON.parse(stored) } : defaultCheckoutForm;
  } catch {
    return defaultCheckoutForm;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, updateQuantity } = useCart();

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMessage, setCouponMessage] = useState({ type: "", text: "" });
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [firstBuyEligibility, setFirstBuyEligibility] =
    useState<FirstBuyEligibilityState>({
      phone: "",
      status: "idle",
      message: "",
    });
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [successOverlayMessage, setSuccessOverlayMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const { lookup: lookupPincode, loading: pincodeLoading, warning: pincodeWarning, reset: resetPincode } = usePincodeAutofill();
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const couponPreview = appliedCoupon
    ? applyShippingCoupon(appliedCoupon, subtotal)
    : null;
  const activeCoupon = couponPreview?.success ? appliedCoupon : null;

  const [formErrors, setFormErrors] = useState<Record<string, string>>({
    firstName: "", lastName: "", mobile: "", addressLine1: "", pincode: "", state: "",
  });
  // Always start empty to match SSR; hydrate from localStorage after mount
  const [formData, setFormData] = useState<CheckoutForm>(defaultCheckoutForm);

  useEffect(() => {
    setFormData(getStoredCheckoutForm());
  }, []);

  useEffect(() => {
    const phone = formData.mobile.trim();
    if (!/^\d{10}$/.test(phone)) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setFirstBuyEligibility({
        phone,
        status: "checking",
        message: "Checking first-order eligibility...",
      });

      try {
        const response = await fetch("/api/shelf-coupons/eligibility", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone }),
          signal: controller.signal,
        });
        const result = (await response.json()) as {
          eligible?: boolean;
          message?: string;
          error?: string;
        };
        if (!response.ok) {
          throw new Error(result.error ?? "Could not verify this number.");
        }

        setFirstBuyEligibility({
          phone,
          status: result.eligible ? "eligible" : "ineligible",
          message:
            result.message ??
            (result.eligible
              ? "New-customer number verified."
              : "FIRSTBUY is unavailable for this number."),
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setFirstBuyEligibility({
          phone,
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not verify this number.",
        });
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [formData.mobile]);

  // ── Delhivery live shipping rate ────────────────────────────────────────────
  const [shippingFee, setShippingFee] = useState<number | null>(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const shippingDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const checkoutAttemptKeyRef = useRef<string | null>(null);

  // Total cart weight (used for Delhivery rate query)
  const totalWeightKg = useMemo(() => calculateTotalWeightKg(
    items.map((i) => ({ name: i.name, quantity: i.quantity, quantityLabel: i.quantityLabel ?? i.name, weightGrams: i.weightGrams }))
  ), [items]);

  // Fetch Delhivery rate whenever pincode is complete (6 digits) or cart weight changes.
  // NOTE: shippingFee holds the customer-facing rate returned by our server.
  // Automatic rewards are reflected in shippingDisplay; shippingFee retains the quoted rate.
  useEffect(() => {
    const pincode = formData.pincode.trim();

    if (pincode.length !== 6) {
      setShippingFee(null);
      return;
    }

    // Debounce 600ms so we don't spam on every keystroke
    if (shippingDebounce.current) clearTimeout(shippingDebounce.current);
    shippingDebounce.current = setTimeout(async () => {
      setShippingLoading(true);
      setShippingError(null);
      try {
        const res = await fetch(
          `/api/shipping/rate?pincode=${pincode}&weight=${totalWeightKg}`
        );
        const data = await res.json();
        if (data.ok || data.fee !== undefined) {
          setShippingFee(data.fee);
        } else {
          setShippingError(data.error ?? "Could not calculate shipping.");
        }
      } catch {
        setShippingError("Network error fetching shipping rate.");
      } finally {
        setShippingLoading(false);
      }
    }, 600);

    return () => { if (shippingDebounce.current) clearTimeout(shippingDebounce.current); };
  }, [formData.pincode, totalWeightKg]);

  useEffect(() => {
    if (!appliedCoupon || activeCoupon) return;

    const timer = window.setTimeout(() => {
      setAppliedCoupon(null);
      setCouponMessage({
        type: "error",
        text: couponPreview?.message ?? "Coupon removed because the cart no longer qualifies.",
      });
      setShowSuccessOverlay(false);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [activeCoupon, appliedCoupon, couponPreview?.message]);

  const hasAutomaticFreeShippingReward =
    isEligibleForFreeShipping(subtotal);
  const firstBuyPhone = formData.mobile.trim();
  const hasCompleteFirstBuyPhone = /^\d{10}$/.test(firstBuyPhone);
  const firstBuyStatusMatchesPhone =
    firstBuyEligibility.phone === firstBuyPhone;
  const isFirstBuyVerified =
    hasCompleteFirstBuyPhone &&
    firstBuyStatusMatchesPhone &&
    firstBuyEligibility.status === "eligible";
  const isFirstBuyChecking =
    hasCompleteFirstBuyPhone &&
    (!firstBuyStatusMatchesPhone || firstBuyEligibility.status === "checking");
  const firstBuyStatusMessage = !hasCompleteFirstBuyPhone
    ? "Enter a complete 10-digit mobile number to check eligibility."
    : isFirstBuyChecking
      ? "Checking first-order eligibility..."
      : firstBuyEligibility.message;
  const hasFirstBuyFreeShipping = activeCoupon === "FIRSTBUY";
  const hasFreeShipping =
    hasAutomaticFreeShippingReward || hasFirstBuyFreeShipping;
  const orderDiscount = couponPreview?.success ? couponPreview.orderDiscount : 0;
  const shippingDisplay = hasFreeShipping ? 0 : (shippingFee ?? 0);

  // Shipping rewards stack with an eligible merchandise discount coupon.
  const shippingSaving = (hasFreeShipping && shippingFee !== null)
    ? shippingFee
    : 0;

  const totalSavings = shippingSaving + orderDiscount;

  const bestCouponCode = useMemo(() => {
    const options = [
      { code: "FLAT50", saving: subtotal >= 499 ? 50 : -1 },
      { code: "FLAT100", saving: subtotal >= 999 ? 100 : -1 },
    ];
    return options.sort((a, b) => b.saving - a.saving)[0]?.saving >= 0
      ? options.sort((a, b) => b.saving - a.saving)[0].code
      : null;
  }, [subtotal]);

  const grandTotal = useMemo(
    () => Math.ceil(subtotal - orderDiscount + shippingDisplay),
    [subtotal, orderDiscount, shippingDisplay]
  );
  const normalizedCouponInput = couponCode.trim().toUpperCase();
  const isFirstBuyInputBlocked =
    normalizedCouponInput === "FIRSTBUY" &&
    (!isFirstBuyVerified || subtotal < FIRSTBUY_THRESHOLD);
  const isCouponApplyDisabled =
    normalizedCouponInput.length === 0 || isFirstBuyInputBlocked;


  // ── Coupon handlers ───────────────────────────────────────────────────────
  const handleApplyCoupon = useCallback((codeToApply?: string | React.MouseEvent) => {
    setCouponMessage({ type: "", text: "" });
    const rawCode = typeof codeToApply === "string" ? codeToApply : couponCode;
    const code = rawCode.trim().toUpperCase();
    if (!code) return;

    if (code === "FIRSTBUY" && !isFirstBuyVerified) {
      setCouponMessage({
        type: "error",
        text: firstBuyStatusMessage,
      });
      return;
    }

    const result = applyShippingCoupon(code, subtotal);
    if (result.success) {
      setAppliedCoupon(code);
      if (typeof codeToApply === "string") {
        setCouponCode(code);
      }
      setCouponMessage({ type: "success", text: result.message });
      setSuccessOverlayMessage(result.message);
      setShowSuccessOverlay(true);
      setTimeout(() => setShowSuccessOverlay(false), 4000); // Overlay stays open for 4 seconds
    } else {
      setCouponMessage({ type: "error", text: result.message });
    }
  }, [couponCode, firstBuyStatusMessage, isFirstBuyVerified, subtotal]);

  const handleRemoveCoupon = useCallback(() => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage({ type: "", text: "" });
  }, []);

  // ── Form handlers ─────────────────────────────────────────────────────────
  const validateField = useCallback((name: string, value: string) => {
    let error = "";
    if (name === "firstName" && !value) error = "First name is required.";
    else if (name === "lastName" && !value) error = "Last name is required.";
    else if (name === "mobile") {
      if (!value) error = "Mobile number is required.";
      else if (value.length !== 10) error = "Must be exactly 10 digits.";
    } else if (name === "addressLine1" && !value) error = "Address is required.";
    else if (name === "pincode") {
      if (!value) error = "Pincode is required.";
      else if (value.length !== 6) error = "Must be exactly 6 digits.";
    } else if (name === "state" && !value) error = "State is required.";
    setFormErrors((prev) => ({ ...prev, [name]: error }));
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      let newValue = value;
      if (name === "firstName" || name === "lastName") newValue = value.replace(/[^A-Za-z\s.]/g, "").slice(0, 30);
      else if (name === "mobile") newValue = value.replace(/\D/g, "").slice(0, 10);
      else if (name === "addressLine1" || name === "addressLine2")
        newValue = value.replace(/[^A-Za-z0-9\s.,\-/#]/g, "").slice(0, 70);
      else if (name === "pincode") {
        newValue = value.replace(/\D/g, "").slice(0, 6);
        if (newValue.length < 6) resetPincode();
      }
      else if (name === "city") newValue = value.replace(/[^A-Za-z\s]/g, "").slice(0, 40);

      // Pure state update — no side effects inside
      setFormData((prev) => {
        const updated = { ...prev, [name]: newValue };
        if (name === "pincode" && newValue.length < 6) {
          updated.city = "";
          updated.state = "";
        }
        window.sessionStorage.setItem(CHECKOUT_FORM_STORAGE_KEY, JSON.stringify(updated));
        return updated;
      });

      if (name === "mobile") {
        setFirstBuyEligibility({ phone: "", status: "idle", message: "" });
        if (appliedCoupon === "FIRSTBUY") {
          setAppliedCoupon(null);
          setCouponCode("");
          setCouponMessage({
            type: "error",
            text: "FIRSTBUY was removed because the mobile number changed.",
          });
          setShowSuccessOverlay(false);
        }
      }

      // Pincode autofill — called OUTSIDE setFormData (side-effect safe)
      if (name === "pincode" && newValue.length === 6) {
        lookupPincode(newValue, (data) => {
          setFormData((p) => {
            const filled = {
              ...p,
              city: data.city || p.city,
              state: data.state || p.state,
            };
            window.sessionStorage.setItem(CHECKOUT_FORM_STORAGE_KEY, JSON.stringify(filled));
            return filled;
          });
        });
      }

      if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: "" }));
    },
    [appliedCoupon, formErrors, lookupPincode, resetPincode]
  );

  const handleBlur = useCallback(
    (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
      const { name, value } = e.target;
      const trimmed = value.trim();
      if (trimmed !== value) {
        setFormData((prev) => {
          const updated = { ...prev, [name]: trimmed };
          window.sessionStorage.setItem(CHECKOUT_FORM_STORAGE_KEY, JSON.stringify(updated));
          return updated;
        });
      }
      validateField(name, trimmed);
    },
    [validateField]
  );

  const isFormValid =
    formData.firstName.trim() !== "" &&
    formData.lastName.trim() !== "" &&
    formData.mobile.trim().length === 10 &&
    formData.addressLine1.trim() !== "" &&
    formData.pincode.trim().length === 6 &&
    formData.state !== "" &&
    Object.values(formErrors).every((e) => e === "");

  // ── Razorpay payment flow ─────────────────────────────────────────────────
  const handlePayNow = useCallback(async () => {
    if (!isFormValid || items.length === 0 || isProcessing) return;
    setPaymentError(null);
    setIsProcessing(true);
    const idempotencyKey =
      checkoutAttemptKeyRef.current ?? crypto.randomUUID();
    checkoutAttemptKeyRef.current = idempotencyKey;

    try {
      // 1. Load Razorpay SDK
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setPaymentError("Could not load payment gateway. Please check your connection.");
        setIsProcessing(false);
        return;
      }

      // 2. Create order on server
      const createRes = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.mobile,
            addressLine1: formData.addressLine1,
            addressLine2: formData.addressLine2,
            city: formData.city,
            pincode: formData.pincode,
            state: formData.state,
          },
          items: items.map((i) => ({
            id: i.id,
            name: i.name,
            price: i.price,
            quantity: i.quantity,
            category: i.category,
            quantityLabel: i.quantityLabel,
            weightGrams: i.weightGrams,    // variant weight for accurate shipping
            slug: i.slug,
          })),

          couponCode: activeCoupon ?? null,
          idempotencyKey,
        }),
      });

      const createData = await createRes.json();
      if (!createRes.ok) {
        setPaymentError(createData.error ?? "Failed to create order.");
        setIsProcessing(false);
        return;
      }

      const {
        orderId,
        razorpayOrderId,
        amount,
        currency,
        keyId,
      } = createData;

      // 3. Open Razorpay modal
      const rzp = new window.Razorpay({
        key: keyId,
        amount,
        currency,
        name: "Bhagi's Kitchen",
        description: "Homestyle Goodness",
        order_id: razorpayOrderId,
        prefill: {
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          contact: `+91${formData.mobile}`,
          email: formData.email || undefined,
        },
        notes: {
          order_id: String(orderId),
          customer_name: `${formData.firstName} ${formData.lastName}`.trim(),
          customer_phone: formData.mobile,
          shipping_city: formData.city,
          source: "bhagis-kitchen-web",
        },
        theme: { color: "#1B4332" },
        modal: {
          ondismiss: () => {
            // Modal closed without completing payment (user cancelled or closed after failure).
            // This is the right place to reset state — NOT in payment.failed.
            setIsProcessing(false);
            setPaymentError("Payment window closed. You can safely retry this same order.");
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          // 4. Verify payment on server
          const verifyRes = await fetch("/api/orders/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              orderId,
            }),
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok) {
            setPaymentError(verifyData.error ?? "Payment verification failed.");
            setIsProcessing(false);
            return;
          }

          // 5. Clear cart and redirect to confirmation using opaque Razorpay Order ID
          window.sessionStorage.removeItem("bhagis-kitchen-cart");
          checkoutAttemptKeyRef.current = null;
          window.dispatchEvent(new Event("bhagis-cart-updated"));
          if (!verifyData.confirmationToken) {
            setPaymentError("Payment succeeded, but the confirmation link could not be created. Please contact support.");
            setIsProcessing(false);
            return;
          }
          router.push(
            `/order-confirmation?id=${encodeURIComponent(response.razorpay_order_id)}&token=${encodeURIComponent(verifyData.confirmationToken)}`
          );
        },
      });

      // NOTE: payment.failed fires when a single attempt fails (wrong MPIN/OTP etc.)
      // but the Razorpay modal stays open and offers a built-in retry.
      // Do NOT call setPaymentError or setIsProcessing here — that would
      // corrupt the UI state while the modal is still alive. If the user
      // retries successfully, handler() fires normally and we verify + redirect.
      rzp.on("payment.failed", (failureResponse: { error: { code: string; description: string; reason: string } }) => {
        console.error("[Razorpay] payment.failed (non-terminal, retry available):", failureResponse.error);
      });

      console.debug("[Razorpay] Opening modal with keyId:", keyId, "orderId:", razorpayOrderId);
      rzp.open();

    } catch (err) {
      console.error("[Checkout] Unexpected error:", err);
      setPaymentError("Something went wrong. Please try again.");
      setIsProcessing(false);
    }
  }, [
    isFormValid, items, isProcessing, formData, activeCoupon, router,
  ]);

  // ── Input field helper ────────────────────────────────────────────────────
  const inputClass = (field: string) =>
    `w-full rounded-xl border ${formErrors[field]
      ? "border-red-400 bg-red-50/50"
      : "border-[#D4E8DA] bg-[#F9F5ED]"
    } px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`;

  return (
    <main className="bg-[#FFFDF7] py-10 sm:py-16">
      <div className="site-container">
        {/* Header */}
        <div className="mb-10 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
            Secure Checkout
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1B4332] sm:text-4xl">
            Complete Your Order
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#7A9580]">
            Fill out your delivery details and pay securely via Razorpay.
          </p>
        </div>

        {/* Offer progress bar */}
        <OfferProgressBar className="mx-auto mb-8 max-w-5xl" collapsible />

        {items.length === 0 ? (
          <div className="mx-auto max-w-md rounded-[28px] border border-dashed border-[#D4E8DA] bg-white px-6 py-12 text-center shadow-sm">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F0FAF3] text-[#40916C]">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <p className="mt-5 text-lg font-semibold text-[#1A2614]">Your cart is empty.</p>
            <p className="mt-2 text-sm text-[#7A9580]">
              Explore our menu and add some homestyle goodness before checking out.
            </p>
            <Button asChild className="mt-6 w-full rounded-full bg-[#1B4332] py-6 text-sm font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F]">
              <Link href="/products">Browse Catalog</Link>
            </Button>
          </div>
        ) : (
          <div className="mx-auto grid max-w-5xl gap-6 sm:gap-8 lg:grid-cols-12 lg:items-start">

            {/* ── Delivery Form ─────────────────────────────────────────── */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white p-4 sm:p-8 shadow-[0_12px_30px_rgba(27,67,50,0.04)] lg:col-span-7">
              <h2 className="mb-6 border-b border-[#EEF4EF] pb-4 font-serif text-2xl font-semibold text-[#1B4332]">
                1. Delivery Details
              </h2>
              <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                {/* First Name + Last Name */}
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <div>
                    <label htmlFor="firstName" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input type="text" id="firstName" name="firstName" required
                      value={formData.firstName} onChange={handleInputChange} onBlur={handleBlur}
                      placeholder="e.g. Bhagi" className={inputClass("firstName")} />
                    {formErrors.firstName && <p className="mt-1 text-xs text-red-500">{formErrors.firstName}</p>}
                  </div>
                  <div>
                    <label htmlFor="lastName" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      Last Name <span className="text-red-500">*</span>
                    </label>
                    <input type="text" id="lastName" name="lastName" required
                      value={formData.lastName} onChange={handleInputChange} onBlur={handleBlur}
                      placeholder="e.g. Kitchen" className={inputClass("lastName")} />
                    {formErrors.lastName && <p className="mt-1 text-xs text-red-500">{formErrors.lastName}</p>}
                  </div>
                </div>

                {/* Mobile */}
                <div>
                  <label htmlFor="mobile" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center rounded-l-xl border border-r-0 border-[#D4E8DA] bg-[#F0FAF3] px-4 py-3 pb-2.5 text-sm font-semibold text-[#5A7059]">
                      +91
                    </span>
                    <input type="tel" id="mobile" name="mobile" required
                      value={formData.mobile} onChange={handleInputChange} onBlur={handleBlur}
                      placeholder="10 digit number"
                      className={`flex-1 min-w-0 rounded-r-xl border ${formErrors.mobile ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`} />
                  </div>
                  {formErrors.mobile && <p className="mt-1 text-xs text-red-500">{formErrors.mobile}</p>}
                </div>

                {/* Address Line 1 */}
                <div>
                  <label htmlFor="addressLine1" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    Address Line 1 <span className="text-red-500">*</span>
                  </label>
                  <input type="text" id="addressLine1" name="addressLine1" required
                    value={formData.addressLine1} onChange={handleInputChange} onBlur={handleBlur}
                    placeholder="Flat/House No, Building, Street" className={inputClass("addressLine1")} />
                  {formErrors.addressLine1 && <p className="mt-1 text-xs text-red-500">{formErrors.addressLine1}</p>}
                </div>

                {/* Address Line 2 */}
                <div>
                  <label htmlFor="addressLine2" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    Address Line 2
                  </label>
                  <input type="text" id="addressLine2" name="addressLine2"
                    value={formData.addressLine2} onChange={handleInputChange} onBlur={handleBlur}
                    placeholder="Locality, Area, Landmark (Optional)"
                    className="w-full rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]" />
                </div>

                {/* City + Pincode */}
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <div>
                    <label htmlFor="city" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      City
                    </label>
                    <input type="text" id="city" name="city"
                      value={formData.city} readOnly tabIndex={-1}
                      placeholder="Auto-filled via Pincode"
                      className="w-full rounded-xl border border-[#D4E8DA] bg-[#F1EBE0] px-4 py-3 pb-2.5 text-sm text-[#556b5d] cursor-not-allowed outline-none" />
                  </div>
                  <div>
                    <label htmlFor="pincode" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      Pincode <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input type="text" id="pincode" name="pincode" required
                        value={formData.pincode} onChange={handleInputChange} onBlur={handleBlur}
                        placeholder="e.g. 500001" className={inputClass("pincode")} />
                      {pincodeLoading && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#40916C]" />
                        </span>
                      )}
                    </div>
                    {formErrors.pincode && <p className="mt-1 text-xs text-red-500">{formErrors.pincode}</p>}
                    {pincodeWarning && !formErrors.pincode && (
                      <p className="mt-1 text-xs text-amber-600">{pincodeWarning}</p>
                    )}
                  </div>
                </div>

                {/* State + Country */}
                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <div>
                    <label htmlFor="state" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      State <span className="text-red-500">*</span>
                    </label>
                    <select id="state" name="state" required
                      value={formData.state} disabled tabIndex={-1}
                      className="w-full rounded-xl border border-[#D4E8DA] bg-[#F1EBE0] px-4 py-3 pb-2.5 text-sm text-[#556b5d] cursor-not-allowed outline-none appearance-none">
                      <option value="" disabled>Auto-filled via Pincode</option>
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    {formErrors.state && <p className="mt-1 text-xs text-red-500">{formErrors.state}</p>}
                  </div>
                  <div>
                    <label htmlFor="country" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      Country
                    </label>
                    <input type="text" id="country" name="country" disabled value="India"
                      className="w-full cursor-not-allowed rounded-xl border border-[#D4E8DA] bg-[#F0FAF3] px-4 py-3 pb-2.5 text-sm font-semibold text-[#5A7059] opacity-70" />
                  </div>
                </div>
              </form>
            </div>

            {/* ── Order Summary ─────────────────────────────────────────── */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-gradient-to-br from-[#F0FAF3] to-[#FFFDF7] p-4 sm:p-8 shadow-[0_12px_30px_rgba(27,67,50,0.06)] lg:col-span-5 lg:sticky lg:top-24">
              <h2 className="mb-6 font-serif text-2xl font-semibold text-[#1B4332]">
                2. Order Summary
              </h2>

              {/* Items list */}
              <div className="max-h-[280px] space-y-4 overflow-y-auto pr-1 custom-scrollbar">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 border-b border-[#D4E8DA] pb-3 last:border-0 last:pb-0">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#1A2614]">{item.name}</p>
                      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-[#7A9580]">{item.category ?? "Product"}</p>
                      <div className="mt-2 inline-flex items-center rounded-full border border-[#D4E8DA] bg-white">
                        <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="px-3 py-1 text-sm font-bold text-[#1B4332]">−</button>
                        <span className="min-w-8 text-center text-sm font-semibold text-[#1A2614]">{item.quantity}</span>
                        <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="px-3 py-1 text-sm font-bold text-[#1B4332]">+</button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#1B4332] whitespace-nowrap">
                      ₹{item.price * item.quantity}
                    </p>
                  </div>
                ))}
              </div>

              {/* Add more items */}
              <div className="mt-4">
                <Button asChild variant="outline"
                  className="w-full rounded-2xl border-2 border-[#D4E8DA] bg-white py-5 text-[11px] sm:text-sm font-bold uppercase tracking-tight sm:tracking-wider text-[#40916C] transition-colors hover:bg-[#F0FAF3] hover:text-[#1B4332]">
                  <Link href="/products" className="flex items-center justify-center gap-2">
                    <ShoppingBag className="h-4 w-4" /> Want to Add more items?
                  </Link>
                </Button>
              </div>

              {/* Offer progress bar inside order summary */}
              <OfferProgressBar className="mt-4" collapsible />

              {hasAutomaticFreeShippingReward && (
                <div className="mt-4 rounded-2xl border border-[#A9D2B7] bg-[#F0FAF3] px-4 py-3">
                  <p className="flex items-center gap-2 text-xs font-bold text-[#1B4332]">
                    <Truck className="h-4 w-4 text-[#40916C]" />
                    Free-shipping reward unlocked automatically
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-[#5A7059]">
                    Your delivery is free, and you can still apply an eligible
                    discount coupon to this order.
                  </p>
                </div>
              )}


              {/* Coupon input */}
              <div className="mt-5 rounded-2xl border border-[#D4E8DA] bg-white p-4 shadow-sm">
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#1B4332]">
                  Have a Coupon Code?
                </label>
                {!activeCoupon ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !isCouponApplyDisabled) {
                            handleApplyCoupon();
                          }
                        }}
                        placeholder="Enter code here"
                        className="flex-1 rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-2 text-sm uppercase text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]"
                      />
                      <Button
                        disabled={isCouponApplyDisabled}
                        onClick={handleApplyCoupon}
                        className="rounded-xl bg-[#1B4332] px-5 font-semibold text-white hover:bg-[#2D6A4F] disabled:bg-[#A5C9B3] disabled:cursor-not-allowed">
                        Apply
                      </Button>
                    </div>
                    {normalizedCouponInput === "FIRSTBUY" ? (
                      <p
                        className={`text-xs font-semibold ${
                          isFirstBuyVerified
                            ? "text-[#40916C]"
                            : "text-amber-700"
                        }`}
                      >
                        {firstBuyStatusMessage}
                      </p>
                    ) : null}
                    {couponMessage.text && (
                      <p className={`text-xs font-semibold ${couponMessage.type === "success" ? "text-[#40916C]" : "text-red-500"}`}>
                        {couponMessage.text}
                      </p>
                    )}
                  </div>
                ) : (
                  <label
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#83C5BE] bg-[#EAF4F4] px-4 py-3 select-none transition hover:bg-[#D5EDED]"
                    title="Uncheck to remove coupon"
                  >
                    {/* Hidden real checkbox */}
                    <input type="checkbox" checked readOnly onChange={handleRemoveCoupon} className="sr-only" />
                    {/* Custom checkbox tick */}
                    <span
                      onClick={handleRemoveCoupon}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[#1B4332] transition hover:bg-[#D9534F]"
                    >
                      <Check className="h-3 w-3 text-white" strokeWidth={3} />
                    </span>
                    <Tag className="h-4 w-4 text-[#1B4332]" />
                    <span className="font-bold text-[#1B4332]">{activeCoupon}</span>
                    <span className="text-xs font-semibold text-[#40916C]">Applied!</span>

                  </label>
                )}
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(true)}
                  className="mt-3 flex items-center gap-1 text-xs font-semibold text-[#40916C] underline underline-offset-2 hover:text-[#1B4332]">
                  <Info className="h-3.5 w-3.5" /> View all valid coupon codes
                </button>
              </div>

              {/* Price breakdown */}
              <div className="mt-6 border-t-2 border-dashed border-[#D4E8DA] pt-5 space-y-3">

                {/* Subtotal */}
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#5A7059]">Subtotal</span>
                  <span className="font-bold text-[#1B4332]">₹{subtotal}</span>
                </div>

                {/* Shipping row */}
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#5A7059] flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5" /> Shipping
                  </span>
                  <div className="flex items-center gap-2">
                    {shippingLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#40916C]" />
                    )}
                    {!shippingLoading && (
                      <span className="font-bold text-[#1A2614]">
                        {/* Always show actual fee; never phantom ₹0 */}
                        {hasFreeShipping && shippingFee !== null ? (
                          <span className="inline-flex items-center gap-2">
                            <span className="text-xs text-[#AAAAAA] line-through">
                              ₹{shippingFee}
                            </span>
                            <span className="text-[#40916C]">FREE</span>
                          </span>
                        ) : shippingFee === null ? (
                          <span className="text-[10px] font-semibold text-[#7A9580] italic">Enter pincode ↑</span>
                        ) : (
                          `₹${shippingFee}`
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Free-shipping reward or first-order benefit */}
                {hasFreeShipping && shippingFee !== null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#40916C] flex items-center gap-1">
                      🚚 {hasAutomaticFreeShippingReward
                        ? "Reward Unlocked — Free Shipping"
                        : "FIRSTBUY Applied — Free Shipping"}
                    </span>
                    <span className="font-bold text-[#40916C]">-₹{shippingFee}</span>
                  </div>
                )}

                {orderDiscount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#40916C]">
                      Coupon discount ({activeCoupon})
                    </span>
                    <span className="font-bold text-[#40916C]">-₹{orderDiscount}</span>
                  </div>
                )}

                {/* Shipping error */}
                {shippingError && (
                  <p className="text-[11px] text-amber-600 font-semibold">
                    ⚠️ {shippingError} — using estimated rate.
                  </p>
                )}

                {/* Total savings banner */}
                {totalSavings > 0 && (
                  <div className="flex items-center justify-between rounded-xl bg-[#F0FAF3] border border-[#D4E8DA] px-3 py-2.5">
                    <span className="text-xs font-bold text-[#1B4332]">🎉 You’re saving on this order!</span>
                    <span className="text-sm font-black text-[#40916C]">₹{totalSavings}</span>
                  </div>
                )}

                {/* Grand total */}
                <div className="flex items-center justify-between pt-2 border-t border-[#EEF4EF]">
                  <span className="text-sm font-bold uppercase tracking-wider text-[#40916C]">Grand Total</span>
                  <span className="text-2xl font-bold text-[#1B4332]">₹{grandTotal}</span>
                </div>
              </div>

              {/* Cancellation Policy Notice */}
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-800 mb-1">
                  Cancellation Policy
                </h3>
                <p className="text-[11px] text-amber-700 leading-relaxed">
                  Please double-check your items and delivery address before proceeding to payment so that delivery is smooth.
                </p>
              </div>

              {/* Pay Now button */}
              <div className="mt-8 space-y-3">
                {paymentError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-600">
                    ⚠️ {paymentError}
                  </div>
                )}
                <Button
                  onClick={handlePayNow}
                  disabled={!isFormValid || isProcessing}
                  id="pay-now-btn"
                  className="w-full flex items-center justify-center gap-2 rounded-full bg-[#1B4332] py-6 text-[13px] font-bold uppercase tracking-[0.14em] text-white hover:bg-[#2D6A4F] disabled:bg-[#A5C9B3] disabled:cursor-not-allowed transition-all">
                  {isProcessing ? (
                    <>
                      <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      Processing…
                    </>
                  ) : (
                    <>
                      🔒 Pay ₹{grandTotal} Securely
                    </>
                  )}
                </Button>
                <p className="text-center text-[10px] leading-5 text-[#7A9580]">
                  By placing this order, you agree to our{" "}
                  <Link href="/terms-of-service" className="font-semibold underline underline-offset-2 hover:text-[#1B4332]">
                    Terms of Service
                  </Link>
                  ,{" "}
                  <Link href="/shipping-policy" className="font-semibold underline underline-offset-2 hover:text-[#1B4332]">
                    Shipping &amp; Delivery Policy
                  </Link>
                  , and{" "}
                  <Link href="/refund-policy" className="font-semibold underline underline-offset-2 hover:text-[#1B4332]">
                    Cancellation &amp; Refund Policy
                  </Link>
                  .
                </p>
                <p className="text-center text-[10px] uppercase tracking-wider text-[#7A9580]">
                  Secured by Razorpay • UPI, Cards, NetBanking, Wallets
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Scrollbar style */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #A5C9B3; border-radius: 4px; }
        `
      }} />

      {/* Coupon Success Overlay */}
      {showSuccessOverlay && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm transition-opacity duration-300">

          <div className="relative z-10 w-full max-w-sm animate-in zoom-in-95 duration-300 rounded-[32px] bg-white p-10 text-center shadow-2xl">
            <h3 className="mb-2 font-serif text-2xl font-bold text-[#1B4332]">Woohoo!</h3>
            <p className="text-sm font-semibold text-[#40916C]">
              {successOverlayMessage}
            </p>
          </div>

          <div className="absolute inset-0 z-[70] pointer-events-none flex items-center justify-center opacity-90">
            <Image src="/Confetti.svg" alt="Confetti" fill sizes="100vw" className="object-cover mix-blend-screen" />
          </div>
        </div>
      )}

      {/* Coupon Modal */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="mb-5 flex items-center justify-between border-b border-[#D4E8DA] pb-4">
              <h3 className="font-serif text-xl font-bold text-[#1A2614]">Available Coupons</h3>
              <button onClick={() => setIsCouponModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0FAF3] text-[#7A9580] hover:text-[#1A2614]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              {ALL_COUPONS.map((coupon) => {
                const meetsMinimum = subtotal >= coupon.minOrder;
                const isFirstBuy = coupon.code === "FIRSTBUY";
                const isApplicable =
                  meetsMinimum && (!isFirstBuy || isFirstBuyVerified);
                const isBestOffer = coupon.code === bestCouponCode;

                return (
                  <div
                    key={coupon.code}
                    className={`relative rounded-2xl border p-4 ${isBestOffer
                      ? "border-[#40916C] bg-gradient-to-br from-[#D8F3DC] to-[#F0FAF3]"
                      : "border-[#D4E8DA] bg-[#F9F5ED]"
                      } ${!isApplicable ? "opacity-50" : ""}`}>
                    {isBestOffer ? (
                      <span className="absolute -top-2 right-4 rounded-full bg-[#1B4332] px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-white">
                        Best saving
                      </span>
                    ) : null}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="mb-1 inline-block rounded-full bg-white px-4 py-1.5 text-sm font-black uppercase tracking-widest text-[#1B4332] shadow-sm">
                          {coupon.code}
                        </div>
                        <p className="mt-2 text-sm font-semibold text-[#40916C]">{coupon.title}</p>
                        <p className="mt-1 text-[11px] leading-4 text-[#5A7059]">{coupon.description}</p>
                        {isFirstBuy ? (
                          <p
                            className={`mt-1 text-[10px] font-semibold ${
                              isFirstBuyVerified
                                ? "text-[#40916C]"
                                : "text-amber-700"
                            }`}
                          >
                            {firstBuyStatusMessage}
                          </p>
                        ) : null}
                        {!meetsMinimum && (
                          <p className="mt-1 text-[10px] font-bold text-red-400">
                            Requires min. order of ₹{coupon.minOrder}
                          </p>
                        )}
                      </div>
                      {isApplicable && (
                        activeCoupon === coupon.code ? (
                          <div className="shrink-0 flex items-center gap-1.5 rounded-xl border border-[#83C5BE] bg-[#D8F3DC] px-3 py-2">
                            <Check className="h-3.5 w-3.5 text-[#1B4332]" strokeWidth={3} />
                            <span className="text-xs font-bold text-[#1B4332]">Applied</span>
                          </div>
                        ) : (
                          <Button
                            onClick={() => {
                              setIsCouponModalOpen(false);
                              handleApplyCoupon(coupon.code);
                            }}
                            className="shrink-0 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white hover:bg-[#2D6A4F]">
                            Apply
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="mt-5 text-center text-[10px] uppercase tracking-wider text-[#7A9580]">
              One coupon per order. The server verifies the final saving before payment.
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
