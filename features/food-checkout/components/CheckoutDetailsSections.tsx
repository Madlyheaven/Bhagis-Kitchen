import { Minus, Phone, Plus, User, X } from "lucide-react";
import { CheckoutSectionTitle } from "@/features/food-checkout/components/CheckoutSectionTitle";
import { FOOD_ADD_ONS, getAddOnCartItem } from "@/lib/food/cart";
import { formatIndianAmount } from "@/lib/formatters/currency";

type FoodAddOnsSectionProps = {
  addOnsSubtotal: number;
  getQuantity: (addOnId: string) => number;
  onAdd: (item: ReturnType<typeof getAddOnCartItem>) => void;
  onRemoveOne: (cartId: string) => void;
  onIncrement: (cartId: string) => void;
  onRemove: (cartId: string) => void;
};

export function FoodAddOnsSection({
  addOnsSubtotal,
  getQuantity,
  onAdd,
  onRemoveOne,
  onIncrement,
  onRemove,
}: FoodAddOnsSectionProps) {
  return (
    <section className="border border-[#E9E9EB] bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6">
      <CheckoutSectionTitle
        number="3"
        title="Add sides"
        description="Add raita or gongura to complete your meal."
      />
      <div className="divide-y divide-[#EFEFEF] border-y border-[#EFEFEF]">
        {FOOD_ADD_ONS.map((addOn) => {
          const quantity = getQuantity(addOn.id);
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
                      onClick={() => onRemoveOne(cartId)}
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
                      onClick={() => onIncrement(cartId)}
                      className="flex h-full w-9 items-center justify-center text-[#E23744]"
                      aria-label={`Increase ${addOn.name} quantity`}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemove(cartId)}
                    className="text-[#9A9A9A] transition hover:text-[#E23744]"
                    aria-label={`Remove ${addOn.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onAdd(getAddOnCartItem(addOn))}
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
          Add-ons subtotal: Rs.{formatIndianAmount(addOnsSubtotal)}
        </p>
      ) : null}
    </section>
  );
}

type FoodCustomerDetailsSectionProps = {
  customerName: string;
  customerPhone: string;
  phoneValid: boolean;
  validationError?: "slot" | "delivery" | "name" | "phone" | null;
  onNameChange: (name: string) => void;
  onPhoneChange: (phone: string) => void;
};

export function FoodCustomerDetailsSection({
  customerName,
  customerPhone,
  phoneValid,
  validationError,
  onNameChange,
  onPhoneChange,
}: FoodCustomerDetailsSectionProps) {
  return (
    <section
      className={`border bg-white p-4 shadow-[0_8px_24px_rgba(28,28,28,0.04)] sm:p-6 ${
        validationError === "name" || validationError === "phone"
          ? "border-[#E23744]"
          : "border-[#E9E9EB]"
      }`}
    >
      <CheckoutSectionTitle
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
              onChange={(event) => onNameChange(event.target.value)}
              aria-invalid={validationError === "name"}
              aria-describedby={
                validationError === "name"
                  ? "food-checkout-name-error"
                  : undefined
              }
              placeholder="Your name"
              className={`w-full rounded-lg border bg-[#F8F8F8] py-3 pl-10 pr-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#E23744] focus:bg-white focus:ring-2 focus:ring-[#FFF1F2] ${
                validationError === "name"
                  ? "border-[#E23744]"
                  : "border-[#DADADA]"
              }`}
            />
          </div>
          {validationError === "name" ? (
            <p
              id="food-checkout-name-error"
              role="alert"
              className="mt-2 text-xs font-medium text-[#D32F2F]"
            >
              Enter your name.
            </p>
          ) : null}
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
                onPhoneChange(event.target.value.replace(/\D/g, ""))
              }
              aria-invalid={
                validationError === "phone" ||
                (!phoneValid && customerPhone.length > 0)
              }
              aria-describedby={
                validationError === "phone" ||
                (!phoneValid && customerPhone.length > 0)
                  ? "food-checkout-phone-error"
                  : undefined
              }
              placeholder="10-digit number"
              className={`w-full rounded-lg border bg-[#F8F8F8] py-3 pl-10 pr-3 text-sm text-[#1C1C1C] outline-none transition focus:border-[#E23744] focus:bg-white focus:ring-2 focus:ring-[#FFF1F2] ${
                validationError === "phone"
                  ? "border-[#E23744]"
                  : "border-[#DADADA]"
              }`}
            />
          </div>
          {(validationError === "phone" ||
            (customerPhone.length > 0 && !phoneValid)) ? (
            <p
              id="food-checkout-phone-error"
              role={validationError === "phone" ? "alert" : undefined}
              className="mt-2 text-xs font-medium text-[#D32F2F]"
            >
              Enter a valid 10-digit mobile number.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
