// ─── Bhagi's Kitchen — Food Order Razorpay Checkout ──────────────────────────
// Loads the Razorpay script, opens the payment modal, calls verify on success.

import type { FoodRewardWallet } from "./reward-coupons";

export interface FoodOrderPaymentSummary {
  orderId: number;
  publicOrderId: number;
  paymentId: string;
  subtotal: number;
  discount: number;
  estimatedDeliveryFee: number;
  originalEstimatedDeliveryFee: number;
  orderTotal: number;
  amountPaid: number;
  remainingDue: number;
  paymentOption: "food_only" | "full";
  rewardCouponCode: string | null;
  rewardCouponExpiresAt: number | null;
  rewardCouponStatus: "PENDING" | "ACTIVE" | null;
  rewardWallet: FoodRewardWallet | null;
  rewardWalletToken: string | null;
  customerOrdersToken: string | null;
  couponCode: string | null;
  deliveryDistanceKm: number | null;
  deliveryDistanceSource: "routing" | "conservative_estimate" | null;
  automaticBenefits: string[];
}

export interface FoodOrderCheckoutParams {
  customer: { name: string; phone: string };
  items: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    variantLabel?: string;
    category?: string;
  }>;
  slot: { date: string; meal: "lunch" | "dinner"; dateLabel: string };
  delivery:
    | { mode: "pickup" }
    | { mode: "rapido"; lat: number; lon: number; distanceKm: number };
  paymentOption: "food_only" | "full";
  idempotencyKey: string;
  couponCode?: string;
  onSuccess: (summary: FoodOrderPaymentSummary) => void;
  onError: (message: string, code?: string) => void;
  onDismiss?: () => void;
}

type RazorpayConstructor = new (options: Record<string, unknown>) => {
  open: () => void;
};

function getRazorpayConstructor() {
  return (window as Window & { Razorpay?: RazorpayConstructor }).Razorpay;
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (getRazorpayConstructor()) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openFoodOrderCheckout(
  params: FoodOrderCheckoutParams
): Promise<void> {
  const {
    customer,
    items,
    slot,
    delivery,
    paymentOption,
    idempotencyKey,
    couponCode,
    onSuccess,
    onError,
    onDismiss,
  } = params;

  // 1. Load Razorpay script
  const loaded = await loadRazorpayScript();
  if (!loaded) {
    onError("Failed to load payment gateway. Please check your connection and try again.");
    return;
  }

  // 2. Create order on server
  let createResponse: {
    ok: boolean;
    orderId: number;
    publicOrderId: number;
    razorpayOrderId: string;
    amount: number;
    currency: string;
    keyId: string;
    couponReservationToken: string | null;
    summary: Omit<
      FoodOrderPaymentSummary,
      | "orderId"
      | "publicOrderId"
      | "paymentId"
      | "rewardCouponCode"
      | "rewardCouponExpiresAt"
      | "rewardCouponStatus"
      | "rewardWallet"
      | "rewardWalletToken"
      | "customerOrdersToken"
    >;
    error?: string;
    code?: string;
  };

  try {
    const res = await fetch("/api/food-orders/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer,
        items,
        slot,
        delivery,
        paymentOption,
        couponCode,
        idempotencyKey,
      }),
    });
    createResponse = await res.json();
    if (!res.ok || !createResponse.ok) {
      onError(createResponse.error ?? "Failed to create order. Please try again.", createResponse.code);
      return;
    }
  } catch {
    onError("Network error while creating order. Please try again.");
    return;
  }

  const description =
    delivery.mode === "pickup"
      ? `Pulavs & Curries — Self Pickup — ${slot.meal} ${slot.dateLabel}`
      : `Pulavs & Curries — Door Delivery — ${slot.meal} ${slot.dateLabel}`;

  // 3. Open Razorpay modal
  const Razorpay = getRazorpayConstructor();
  if (!Razorpay) {
    onError("Payment gateway is unavailable. Please try again.");
    return;
  }

  const rzp = new Razorpay({
    key: createResponse.keyId,
    amount: createResponse.amount,
    currency: createResponse.currency,
    order_id: createResponse.razorpayOrderId,
    name: "Bhagi's Kitchen",
    description,
    image: "/images/brand/logo.png",
    prefill: {
      name: customer.name,
      contact: customer.phone,
    },
    theme: { color: "#E23744" },
    modal: {
      ondismiss: () => {
        // Modal closed without completing — user cancelled or closed after a failed attempt.
        // Call onError so the UI resets; payment.failed is NOT terminal so we don't handle it.
        onError("Payment window closed. You can safely retry this same order.");
        onDismiss?.();
      },
    },
    handler: async (response: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      // 4. Verify payment on server
      try {
        const verifyPayment = () => fetch("/api/food-orders/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              orderId: createResponse.orderId,
            }),
          });
        let verifyRes = await verifyPayment();
        let verifyData = await verifyRes.json();
        for (let attempt = 0; attempt < 5 && verifyRes.status === 202 && verifyData.code === "PAYMENT_PENDING"; attempt++) {
          await new Promise((resolve) => window.setTimeout(resolve, 1500));
          verifyRes = await verifyPayment();
          verifyData = await verifyRes.json();
        }
        if (!verifyRes.ok || !verifyData.ok) {
          onError(
            verifyData.error ??
              "Payment received but verification failed. Please contact us on WhatsApp.",
            verifyData.code,
          );
          return;
        }
        onSuccess({
          orderId: createResponse.orderId,
          publicOrderId: createResponse.publicOrderId,
          paymentId: response.razorpay_payment_id,
          ...createResponse.summary,
          rewardCouponCode: verifyData.rewardCouponCode ?? null,
          rewardCouponExpiresAt: verifyData.rewardCouponExpiresAt ?? null,
          rewardCouponStatus: verifyData.rewardCouponStatus ?? null,
          rewardWallet: verifyData.rewardWallet ?? null,
          rewardWalletToken: verifyData.rewardWalletToken ?? null,
          customerOrdersToken: verifyData.customerOrdersToken ?? null,
        });
      } catch {
        onError(
          "Payment received but verification failed. Please contact us on WhatsApp with your order details."
        );
      }
    },
  });

  rzp.open();
}
