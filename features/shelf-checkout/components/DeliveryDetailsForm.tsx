import type { ChangeEvent, FocusEvent } from "react";
import { BadgeCheck, Gift, Loader2, ShieldAlert } from "lucide-react";
import {
  INDIAN_STATES,
  type CheckoutForm,
  type FirstBuyEligibilityState,
} from "@/features/shelf-checkout/model";

type DeliveryDetailsFormProps = {
  formData: CheckoutForm;
  formErrors: Record<string, string>;
  firstBuyStatus: FirstBuyEligibilityState["status"];
  firstBuyStatusMessage: string;
  firstBuyThreshold: number;
  pincodeLoading: boolean;
  pincodeWarning: string | null;
  onInputChange: (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => void;
  onBlur: (event: FocusEvent<HTMLInputElement | HTMLSelectElement>) => void;
};

export function DeliveryDetailsForm({
  formData,
  formErrors,
  firstBuyStatus,
  firstBuyStatusMessage,
  firstBuyThreshold,
  pincodeLoading,
  pincodeWarning,
  onInputChange,
  onBlur,
}: DeliveryDetailsFormProps) {
  const inputClass = (field: string) =>
    `w-full rounded-xl border ${
      formErrors[field]
        ? "border-red-400 bg-red-50/50"
        : "border-[#D4E8DA] bg-[#F9F5ED]"
    } px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`;

  return (
    <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white p-4 shadow-[0_12px_30px_rgba(27,67,50,0.04)] sm:p-8 lg:col-span-7">
      <h2 className="mb-6 border-b border-[#EEF4EF] pb-4 font-serif text-2xl font-semibold text-[#1B4332]">
        1. Delivery Details
      </h2>
      <form className="space-y-5" onSubmit={(event) => event.preventDefault()}>
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
            >
              First Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="firstName"
              name="firstName"
              required
              value={formData.firstName}
              onChange={onInputChange}
              onBlur={onBlur}
              placeholder="e.g. Bhagi"
              className={inputClass("firstName")}
            />
            {formErrors.firstName ? (
              <p className="mt-1 text-xs text-red-500">
                {formErrors.firstName}
              </p>
            ) : null}
          </div>
          <div>
            <label
              htmlFor="lastName"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
            >
              Last Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="lastName"
              name="lastName"
              required
              value={formData.lastName}
              onChange={onInputChange}
              onBlur={onBlur}
              placeholder="e.g. Kitchen"
              className={inputClass("lastName")}
            />
            {formErrors.lastName ? (
              <p className="mt-1 text-xs text-red-500">
                {formErrors.lastName}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="mobile"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
          >
            Mobile Number <span className="text-red-500">*</span>
          </label>
          <div className="flex">
            <span className="inline-flex items-center rounded-l-xl border border-r-0 border-[#D4E8DA] bg-[#F0FAF3] px-4 py-3 pb-2.5 text-sm font-semibold text-[#5A7059]">
              +91
            </span>
            <input
              type="tel"
              id="mobile"
              name="mobile"
              required
              value={formData.mobile}
              onChange={onInputChange}
              onBlur={onBlur}
              placeholder="10 digit number"
              className={`min-w-0 flex-1 rounded-r-xl border ${formErrors.mobile ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`}
            />
          </div>
          {formErrors.mobile ? (
            <p className="mt-1 text-xs text-red-500">{formErrors.mobile}</p>
          ) : null}
          <div
            aria-live="polite"
            className={`mt-3 flex gap-3 rounded-2xl border px-3.5 py-3 ${
              firstBuyStatus === "eligible"
                ? "border-[#A9D2B7] bg-[#F0FAF3]"
                : firstBuyStatus === "ineligible" || firstBuyStatus === "error"
                  ? "border-amber-200 bg-amber-50/70"
                  : "border-[#E7D9B7] bg-[#FFF9EA]"
            }`}
          >
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                firstBuyStatus === "eligible"
                  ? "bg-[#DDF2E4] text-[#2D6A4F]"
                  : firstBuyStatus === "ineligible" || firstBuyStatus === "error"
                    ? "bg-amber-100 text-amber-700"
                    : "bg-[#F8EAC4] text-[#9A6A13]"
              }`}
            >
              {firstBuyStatus === "checking" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : firstBuyStatus === "eligible" ? (
                <BadgeCheck className="h-4 w-4" />
              ) : firstBuyStatus === "ineligible" || firstBuyStatus === "error" ? (
                <ShieldAlert className="h-4 w-4" />
              ) : (
                <Gift className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1B4332]">
                First Shelf order? Your shipping could be FREE
              </p>
              <p
                className={`mt-1 text-[11px] leading-4 ${
                  firstBuyStatus === "eligible"
                    ? "font-semibold text-[#2D6A4F]"
                    : firstBuyStatus === "ineligible" || firstBuyStatus === "error"
                      ? "text-amber-800"
                      : "text-[#6F684F]"
                }`}
              >
                {firstBuyStatusMessage}
              </p>
              {firstBuyStatus === "idle" ? (
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9A6A13]">
                  Minimum cart Rs.{firstBuyThreshold} · Code FIRSTBUY
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="addressLine1"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
          >
            Address Line 1 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="addressLine1"
            name="addressLine1"
            required
            value={formData.addressLine1}
            onChange={onInputChange}
            onBlur={onBlur}
            placeholder="Flat/House No, Building, Street"
            className={inputClass("addressLine1")}
          />
          {formErrors.addressLine1 ? (
            <p className="mt-1 text-xs text-red-500">
              {formErrors.addressLine1}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="addressLine2"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
          >
            Address Line 2
          </label>
          <input
            type="text"
            id="addressLine2"
            name="addressLine2"
            value={formData.addressLine2}
            onChange={onInputChange}
            onBlur={onBlur}
            placeholder="Locality, Area, Landmark (Optional)"
            className="w-full rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          <div>
            <label
              htmlFor="city"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
            >
              City
            </label>
            <input
              type="text"
              id="city"
              name="city"
              value={formData.city}
              readOnly
              tabIndex={-1}
              placeholder="Auto-filled via Pincode"
              className="w-full cursor-not-allowed rounded-xl border border-[#D4E8DA] bg-[#F1EBE0] px-4 py-3 pb-2.5 text-sm text-[#556b5d] outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="pincode"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
            >
              Pincode <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                id="pincode"
                name="pincode"
                required
                value={formData.pincode}
                onChange={onInputChange}
                onBlur={onBlur}
                placeholder="e.g. 500001"
                className={inputClass("pincode")}
              />
              {pincodeLoading ? (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#40916C]" />
                </span>
              ) : null}
            </div>
            {formErrors.pincode ? (
              <p className="mt-1 text-xs text-red-500">
                {formErrors.pincode}
              </p>
            ) : null}
            {pincodeWarning && !formErrors.pincode ? (
              <p className="mt-1 text-xs text-amber-600">{pincodeWarning}</p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          <div>
            <label
              htmlFor="state"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
            >
              State <span className="text-red-500">*</span>
            </label>
            <select
              id="state"
              name="state"
              required
              value={formData.state}
              disabled
              tabIndex={-1}
              className="w-full cursor-not-allowed appearance-none rounded-xl border border-[#D4E8DA] bg-[#F1EBE0] px-4 py-3 pb-2.5 text-sm text-[#556b5d] outline-none"
            >
              <option value="" disabled>
                Auto-filled via Pincode
              </option>
              {INDIAN_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            {formErrors.state ? (
              <p className="mt-1 text-xs text-red-500">{formErrors.state}</p>
            ) : null}
          </div>
          <div>
            <label
              htmlFor="country"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]"
            >
              Country
            </label>
            <input
              type="text"
              id="country"
              name="country"
              disabled
              value="India"
              className="w-full cursor-not-allowed rounded-xl border border-[#D4E8DA] bg-[#F0FAF3] px-4 py-3 pb-2.5 text-sm font-semibold text-[#5A7059] opacity-70"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
