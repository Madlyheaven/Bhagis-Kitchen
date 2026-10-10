import Link from "next/link";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Gift,
  MapPin,
  MessageCircle,
  ReceiptText,
  ShieldCheck,
  X,
} from "lucide-react";
import { PrintableInvoice } from "@/components/orders/PrintableInvoice";
import type { FoodOrderConfirmation } from "@/features/food-checkout/types";
import { formatIndianAmount } from "@/lib/formatters/currency";
import {
  FOOD_DELIVERY_ESTIMATE_NOTICE,
  FOOD_PICKUP_MAPS_URL,
  FOOD_PICKUP_READY_NOTICE,
} from "@/lib/food/order-config";
import {
  FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL,
  FOOD_REWARD_VALIDITY_DAYS,
} from "@/lib/food/rewards";

type FoodOrderConfirmationViewProps = {
  confirmation: FoodOrderConfirmation;
  couponCopied: boolean;
  showRewardModal: boolean;
  onCopyRewardCoupon: (code: string) => void;
  onCloseRewardModal: () => void;
};

export function FoodOrderConfirmationView({
  confirmation,
  couponCopied,
  showRewardModal,
  onCopyRewardCoupon,
  onCloseRewardModal,
}: FoodOrderConfirmationViewProps) {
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
                    {FOOD_REWARD_MIN_REDEMPTION_SUBTOTAL} or more. It activates
                    after this order is delivered, then remains valid for{" "}
                    {FOOD_REWARD_VALIDITY_DAYS} days.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onCopyRewardCoupon(confirmation.rewardCouponCode!)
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
                        Qty {item.quantity} x Rs.
                        {formatIndianAmount(item.itemPrice)}
                      </p>
                      {item.addOns?.length ? (
                        <p className="mt-1 text-xs leading-5 text-[#696969]">
                          Add-ons: {" "}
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
                      Rs.
                      {formatIndianAmount(item.itemPrice * item.quantity)}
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
                        <MapPin className="h-3.5 w-3.5" /> Open pickup point in
                        Google Maps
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
                        Confirmed distance: {confirmation.distanceKm ?? "-"} km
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
                  Rs.{formatIndianAmount(confirmation.subtotal)}
                </span>
              </div>
              {confirmation.discount > 0 ? (
                <div className="flex justify-between font-semibold text-[#18864B]">
                  <span>{confirmation.couponCode ?? "Offer discount"}</span>
                  <span>-Rs.{formatIndianAmount(confirmation.discount)}</span>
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
                        {formatIndianAmount(
                          confirmation.originalEstimatedDeliveryFee,
                        )}
                      </span>
                      <span>FREE</span>
                    </span>
                  ) : confirmation.deliveryMode === "pickup" ? (
                    "FREE"
                  ) : (
                    `Rs.${formatIndianAmount(confirmation.estimatedDeliveryFee)}`
                  )}
                </span>
              </div>
              <div className="flex justify-between border-t border-dashed border-[#DADADA] pt-3 font-bold text-[#1C1C1C]">
                <span>Estimated order total</span>
                <span>Rs.{formatIndianAmount(confirmation.orderTotal)}</span>
              </div>
              <div className="flex justify-between border-t border-[#EFEFEF] pt-3 text-[#18864B]">
                <span className="font-semibold">Paid online</span>
                <span className="font-bold">
                  Rs.{formatIndianAmount(confirmation.amountPaid)}
                </span>
              </div>
              <div
                className={`flex justify-between border-t pt-3 ${confirmation.remainingDue > 0 ? "border-[#F2C997] text-[#9A4C00]" : "border-[#EFEFEF] text-[#18864B]"}`}
              >
                <span className="font-semibold">Remaining to pay</span>
                <span className="font-bold">
                  Rs.{formatIndianAmount(confirmation.remainingDue)}
                </span>
              </div>
            </div>

            {confirmation.remainingDue > 0 ? (
              <div className="mt-5 border border-[#F2C997] bg-[#FFF8F0] p-4 text-xs leading-5 text-[#7A3500]">
                <p className="font-bold">Payment due to the rider</p>
                <p className="mt-1">
                  Pay the estimated delivery fee of Rs.
                  {formatIndianAmount(confirmation.remainingDue)} directly to
                  the delivery rider. The final rider charge may vary.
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
              href="/my-orders"
              className="mt-3 flex min-h-12 w-full items-center justify-center rounded-lg bg-[#E23744] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#C62835]"
            >
              Go To My Orders
            </Link>
            <Link
              href="/food/all"
              className="mt-3 flex min-h-12 w-full items-center justify-center rounded-lg border border-[#E9E9EB] px-5 py-3 text-sm font-bold text-[#696969] transition hover:border-[#E23744] hover:text-[#E23744]"
            >
              Back to menu
            </Link>
          </aside>
        </div>

        <PrintableInvoice
          theme="food"
          orderNumber={`BKF-${confirmation.publicOrderId}`}
          issuedAt={new Date(confirmation.confirmedAt).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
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
                  `Pay the estimated delivery amount of Rs.${formatIndianAmount(confirmation.remainingDue)} to the rider.`,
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
                  `Coupon ${confirmation.couponCode}: Rs.${formatIndianAmount(confirmation.discount)} saved`,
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
              onClick={onCloseRewardModal}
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
                  onCopyRewardCoupon(confirmation.rewardCouponCode!)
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
                onClick={onCloseRewardModal}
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
