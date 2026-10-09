import Image from "next/image";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ALL_COUPONS } from "@/lib/services/shipping-fees";

type CouponSuccessOverlayProps = {
  open: boolean;
  message: string;
};

export function CouponSuccessOverlay({
  open,
  message,
}: CouponSuccessOverlayProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm transition-opacity duration-300">
      <div className="relative z-10 w-full max-w-sm animate-in rounded-[32px] bg-white p-10 text-center shadow-2xl zoom-in-95 duration-300">
        <h3 className="mb-2 font-serif text-2xl font-bold text-[#1B4332]">
          Woohoo!
        </h3>
        <p className="text-sm font-semibold text-[#40916C]">{message}</p>
      </div>
      <div className="pointer-events-none absolute inset-0 z-[70] flex items-center justify-center opacity-90">
        <Image
          src="/Confetti.svg"
          alt="Confetti"
          fill
          sizes="100vw"
          className="object-cover mix-blend-screen"
        />
      </div>
    </div>
  );
}

type ShelfCouponModalProps = {
  open: boolean;
  subtotal: number;
  activeCoupon: string | null;
  bestCouponCode: string | null;
  isFirstBuyVerified: boolean;
  firstBuyStatusMessage: string;
  onApply: (code: string) => void;
  onClose: () => void;
};

export function ShelfCouponModal({
  open,
  subtotal,
  activeCoupon,
  bestCouponCode,
  isFirstBuyVerified,
  firstBuyStatusMessage,
  onApply,
  onClose,
}: ShelfCouponModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[24px] bg-white p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#D4E8DA] pb-4">
          <h3 className="font-serif text-xl font-bold text-[#1A2614]">
            Available Coupons
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0FAF3] text-[#7A9580] hover:text-[#1A2614]"
            aria-label="Close available coupons"
          >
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
                className={`relative rounded-2xl border p-4 ${
                  isBestOffer
                    ? "border-[#40916C] bg-gradient-to-br from-[#D8F3DC] to-[#F0FAF3]"
                    : "border-[#D4E8DA] bg-[#F9F5ED]"
                } ${!isApplicable ? "opacity-50" : ""}`}
              >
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
                    <p className="mt-2 text-sm font-semibold text-[#40916C]">
                      {coupon.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-4 text-[#5A7059]">
                      {coupon.description}
                    </p>
                    {isFirstBuy ? (
                      <p
                        className={`mt-1 text-[10px] font-semibold ${isFirstBuyVerified ? "text-[#40916C]" : "text-amber-700"}`}
                      >
                        {firstBuyStatusMessage}
                      </p>
                    ) : null}
                    {!meetsMinimum ? (
                      <p className="mt-1 text-[10px] font-bold text-red-400">
                        Requires min. order of ₹{coupon.minOrder}
                      </p>
                    ) : null}
                  </div>
                  {isApplicable ? (
                    activeCoupon === coupon.code ? (
                      <div className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#83C5BE] bg-[#D8F3DC] px-3 py-2">
                        <Check
                          className="h-3.5 w-3.5 text-[#1B4332]"
                          strokeWidth={3}
                        />
                        <span className="text-xs font-bold text-[#1B4332]">
                          Applied
                        </span>
                      </div>
                    ) : (
                      <Button
                        onClick={() => {
                          onClose();
                          onApply(coupon.code);
                        }}
                        className="shrink-0 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-bold text-white hover:bg-[#2D6A4F]"
                      >
                        Apply
                      </Button>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-5 text-center text-[10px] uppercase tracking-wider text-[#7A9580]">
          One coupon per order. The server verifies the final saving before
          payment.
        </p>
      </div>
    </div>
  );
}
