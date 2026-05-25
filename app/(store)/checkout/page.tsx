"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  type CartItem,
  getCartSubtotal,
  getStoredCart,
  updateStoredCartQuantity,
  CART_UPDATED_EVENT,
} from "@/lib/cart";
import { buildWhatsAppCheckoutUrl } from "@/lib/whatsapp";
import { ShoppingBag } from "lucide-react";

const INDIAN_STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];

export default function CheckoutPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [isCouponModalOpen, setIsCouponModalOpen] = useState(false);
  const [couponMessage, setCouponMessage] = useState({ type: "", text: "" });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({
    name: "",
    mobile: "",
    addressLine1: "",
    pincode: "",
    state: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    addressLine1: "",
    addressLine2: "",
    pincode: "",
    state: "",
  });

  useEffect(() => {
    const syncCart = () => setItems(getStoredCart());
    syncCart();

    const storedForm = window.localStorage.getItem("bhagis_checkout_form");
    if (storedForm) {
      try {
        setFormData(JSON.parse(storedForm));
      } catch (e) { }
    }
    setIsMounted(true);

    window.addEventListener(CART_UPDATED_EVENT, syncCart);
    return () => window.removeEventListener(CART_UPDATED_EVENT, syncCart);
  }, []);

  const subtotal = useMemo(() => getCartSubtotal(items), [items]);

  const discount = useMemo(() => {
    if (appliedCoupon === "WELCOME10" && subtotal >= 1299) {
      return subtotal * 0.1;
    }
    return 0;
  }, [appliedCoupon, subtotal]);

  const shippingInfo = useMemo(() => {
    if (subtotal === 0) return { fee: 0, original: null };
    if (subtotal <= 499) return { fee: 49, original: null };
    if (subtotal <= 898) return { fee: 79, original: null };
    return { fee: 0, original: 79 };
  }, [subtotal]);

  const finalTotal = Math.ceil(subtotal - discount + shippingInfo.fee);
  const finalDiscount = Math.ceil(discount);

  const handleApplyCoupon = () => {
    setCouponMessage({ type: "", text: "" });
    const code = couponCode.trim().toUpperCase();
    if (!code) return;

    if (code === "WELCOME10") {
      if (subtotal >= 1299) {
        setAppliedCoupon("WELCOME10");
        setCouponMessage({ type: "success", text: "Coupon applied! 10% discount added." });
      } else {
        setCouponMessage({ type: "error", text: "Cart value must be Rs. 1299 or more to use this coupon." });
      }
    } else {
      setCouponMessage({ type: "error", text: "Invalid coupon code." });
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponMessage({ type: "", text: "" });
  };

  const validateField = (name: string, value: string) => {
    let error = "";
    if (name === "name" && !value) error = "Name is required.";
    else if (name === "mobile") {
      if (!value) error = "Mobile number is required.";
      else if (value.length !== 10) error = "Must be exactly 10 digits.";
    }
    else if (name === "addressLine1" && !value) error = "Address is required.";
    else if (name === "pincode") {
      if (!value) error = "Pincode is required.";
      else if (value.length !== 6) error = "Must be exactly 6 digits.";
    }
    else if (name === "state" && !value) error = "State is required.";

    setFormErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    let newValue = value;

    if (name === "name") {
      newValue = value.replace(/[^A-Za-z\s.]/g, "").slice(0, 50);
    } else if (name === "mobile") {
      newValue = value.replace(/\D/g, "").slice(0, 10);
    } else if (name === "addressLine1" || name === "addressLine2") {
      newValue = value.replace(/[^A-Za-z0-9\s.,\-/#]/g, "").slice(0, 70);
    } else if (name === "pincode") {
      newValue = value.replace(/\D/g, "").slice(0, 6);
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: newValue };
      window.localStorage.setItem("bhagis_checkout_form", JSON.stringify(updated));
      return updated;
    });

    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const trimmedValue = value.trim();

    if (trimmedValue !== value) {
      setFormData((prev) => {
        const updated = { ...prev, [name]: trimmedValue };
        window.localStorage.setItem("bhagis_checkout_form", JSON.stringify(updated));
        return updated;
      });
    }

    validateField(name, trimmedValue);
  };

  const isFormValid =
    formData.name.trim() !== "" &&
    formData.mobile.trim().length === 10 &&
    formData.addressLine1.trim() !== "" &&
    formData.pincode.trim().length === 6 &&
    formData.state !== "" &&
    Object.values(formErrors).every((err) => err === "");

  const handleCheckout = () => {
    if (!isFormValid) return;

    let cartText = "";
    items.forEach((item, index) => {
      // In product catalog, we have modified the item name to include variant.
      // So no need to append the variant manually, just use item.name.
      cartText += `${index + 1}. ${item.name} (${item.category || "General"})\n   Qty: ${item.quantity} x Rs. ${item.price} = Rs. ${item.quantity * item.price}\n`;
    });
    const shippingText = shippingInfo.fee === 0 ? "Free" : `Rs. ${shippingInfo.fee}`;

    if (finalDiscount > 0) {
      cartText += `\n*Subtotal:* Rs. ${subtotal}\n*Discount (${appliedCoupon}):* -Rs. ${finalDiscount}\n*Shipping:* ${shippingText}\n*Total Amount:* Rs. ${finalTotal}`;
    } else {
      cartText += `\n*Subtotal:* Rs. ${subtotal}\n*Shipping:* ${shippingText}\n*Total Amount:* Rs. ${finalTotal}`;
    }

    const url = buildWhatsAppCheckoutUrl(formData, cartText);

    // Open WhatsApp
    window.location.href = url;
  };

  if (!isMounted) return null;

  return (
    <main className="bg-[#FFFDF7] py-10 sm:py-16">
      <div className="site-container">
        <div className="mb-10 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#40916C]">
            Checkout Process
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1A2614] sm:text-4xl text-[#1B4332]">
            Complete Your Order
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[#7A9580]">
            Fill out your delivery details to generate an order invoice. Your order will be placed instantly via WhatsApp!
          </p>
        </div>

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
            {/* Form Section */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white p-4 sm:p-8 shadow-[0_12px_30px_rgba(27,67,50,0.04)] lg:col-span-7">
              <h2 className="mb-6 border-b border-[#EEF4EF] pb-4 font-serif text-2xl font-semibold text-[#1B4332]">
                1. Delivery Details
              </h2>
              <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                <div>
                  <label htmlFor="name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="Enter your full name"
                    className={`w-full rounded-xl border ${formErrors.name ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`}
                  />
                  {formErrors.name && <p className="mt-1 text-xs text-red-500">{formErrors.name}</p>}
                </div>

                <div>
                  <label htmlFor="mobile" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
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
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      placeholder="10 digit number"
                      className={`flex-1 min-w-0 rounded-r-xl border ${formErrors.mobile ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`}
                    />
                  </div>
                  {formErrors.mobile && <p className="mt-1 text-xs text-red-500">{formErrors.mobile}</p>}
                </div>

                <div>
                  <label htmlFor="addressLine1" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    Address Line 1 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="addressLine1"
                    name="addressLine1"
                    required
                    value={formData.addressLine1}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="Flat/House No, Building, Street"
                    className={`w-full rounded-xl border ${formErrors.addressLine1 ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`}
                  />
                  {formErrors.addressLine1 && <p className="mt-1 text-xs text-red-500">{formErrors.addressLine1}</p>}
                </div>

                <div>
                  <label htmlFor="addressLine2" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    Address Line 2
                  </label>
                  <input
                    type="text"
                    id="addressLine2"
                    name="addressLine2"
                    value={formData.addressLine2}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="Locality, Area, Landmark (Optional)"
                    className="w-full rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-6">
                  <div>
                    <label htmlFor="pincode" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                      Pincode <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      id="pincode"
                      name="pincode"
                      required
                      value={formData.pincode}
                      onChange={handleInputChange}
                      onBlur={handleBlur}
                      placeholder="e.g. 500001"
                      className={`w-full rounded-xl border ${formErrors.pincode ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`}
                    />
                    {formErrors.pincode && <p className="mt-1 text-xs text-red-500">{formErrors.pincode}</p>}
                  </div>

                  <div>
                    <label htmlFor="country" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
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

                <div>
                  <label htmlFor="state" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40916C]">
                    State <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="state"
                    name="state"
                    required
                    value={formData.state}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    className={`w-full rounded-xl border ${formErrors.state ? "border-red-400 bg-red-50/50" : "border-[#D4E8DA] bg-[#F9F5ED]"} px-4 py-3 pb-2.5 text-sm text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]`}
                  >
                    <option value="" disabled>Select your state</option>
                    {INDIAN_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                  {formErrors.state && <p className="mt-1 text-xs text-red-500">{formErrors.state}</p>}
                </div>
              </form>
            </div>

            {/* Application Cart Review Summary */}
            <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-gradient-to-br from-[#F0FAF3] to-[#FFFDF7] p-4 sm:p-8 shadow-[0_12px_30px_rgba(27,67,50,0.06)] lg:col-span-5 lg:sticky lg:top-24">
              <h2 className="mb-6 font-serif text-2xl font-semibold text-[#1B4332]">
                2. Order Summary
              </h2>
              <div className="max-h-[300px] space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4 border-b border-[#D4E8DA] pb-3 last:border-0 last:pb-0">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#1A2614]">{item.name}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-wider text-[#7A9580]">
                        {item.category ?? "Product"}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[#D4E8DA] bg-white">
                          <button
                            type="button"
                            onClick={() => updateStoredCartQuantity(item.id, item.quantity - 1)}
                            className="px-3 py-1 text-sm font-bold text-[#1B4332]"
                          >
                            -
                          </button>
                          <span className="min-w-8 text-center text-sm font-semibold text-[#1A2614]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateStoredCartQuantity(item.id, item.quantity + 1)}
                            className="px-3 py-1 text-sm font-bold text-[#1B4332]"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#1B4332] whitespace-nowrap">
                      Rs. {item.price * item.quantity}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <Button asChild variant="outline" className="w-full rounded-2xl border-2 border-[#D4E8DA] bg-white py-5 text-[11px] sm:text-sm font-bold uppercase tracking-tight sm:tracking-wider text-[#40916C] transition-colors hover:bg-[#F0FAF3] hover:text-[#1B4332]">
                  <Link href="/products" className="flex items-center justify-center gap-2">
                    <ShoppingBag className="h-4 w-4" /> Want to Add more items ?
                  </Link>
                </Button>
              </div>

              <div className="mt-6 rounded-2xl border border-[#D4E8DA] bg-white p-4 shadow-sm">
                <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#1B4332]">
                  Have a Coupon Code?
                </label>
                {!appliedCoupon ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="Enter code here"
                        className="flex-1 rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-2 text-sm uppercase text-[#1A2614] outline-none transition focus:border-[#40916C] focus:bg-white focus:ring-2 focus:ring-[#E6F3EA]"
                      />
                      <Button
                        disabled={!couponCode.trim()}
                        onClick={handleApplyCoupon}
                        className="rounded-xl bg-[#1B4332] px-5 font-semibold text-white hover:bg-[#2D6A4F] disabled:bg-[#A5C9B3] disabled:cursor-not-allowed"
                      >
                        Apply
                      </Button>
                    </div>
                    {couponMessage.text && (
                      <p className={`text-xs font-semibold ${couponMessage.type === "success" ? "text-[#40916C]" : "text-red-500"}`}>
                        {couponMessage.text}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-xl border border-[#83C5BE] bg-[#EAF4F4] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1B4332]">{appliedCoupon}</span>
                      <span className="text-xs font-semibold text-[#40916C]">Applied!</span>
                    </div>
                    <button onClick={handleRemoveCoupon} className="text-xs font-bold text-red-500 hover:underline">
                      Remove
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setIsCouponModalOpen(true)}
                  className="mt-3 text-xs font-semibold text-[#40916C] underline underline-offset-2 hover:text-[#1B4332]"
                >
                  View current valid coupon codes
                </button>
              </div>

              <div className="mt-6 border-t-2 border-dashed border-[#D4E8DA] pt-5 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#5A7059]">Subtotal</span>
                  <span className="font-bold text-[#1B4332]">Rs. {subtotal}</span>
                </div>

                {finalDiscount > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#40916C]">Discount ({appliedCoupon})</span>
                    <span className="font-bold text-[#40916C]">- Rs. {finalDiscount}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-[#5A7059]">Shipping</span>
                  <div className="flex items-center gap-2">
                    {shippingInfo.original !== null && (
                      <span className="text-sm font-semibold text-red-400 line-through">Rs. {shippingInfo.original}</span>
                    )}
                    <span className="font-bold text-[#1A2614]">{shippingInfo.fee === 0 ? "Free" : `Rs. ${shippingInfo.fee}`}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#EEF4EF]">
                  <span className="text-sm font-bold uppercase tracking-wider text-[#40916C]">Grand Total</span>
                  <span className="text-2xl font-bold text-[#1B4332]">Rs. {finalTotal}</span>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <Button
                  onClick={handleCheckout}
                  disabled={!isFormValid}
                  className="w-full flex items-center justify-center rounded-full bg-[#1B4332] py-6 text-[12px] sm:text-[13px] font-bold uppercase tracking-normal sm:tracking-[0.14em] text-white hover:bg-[#2D6A4F] disabled:bg-[#A5C9B3] disabled:cursor-not-allowed"
                >
                  Confirm & Place via WhatsApp
                </Button>
                <p className="text-center text-[10px] uppercase tracking-wider text-[#7A9580]">
                  You will be redirected to WhatsApp to send this invoice.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Custom styles for scrollbar if needed */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #A5C9B3;
          border-radius: 4px;
        }
        `
      }} />

      {/* Coupon Modal */}
      {isCouponModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-[#D4E8DA] pb-3">
              <h3 className="font-serif text-xl font-bold text-[#1A2614]">Available Coupons</h3>
              <button
                onClick={() => setIsCouponModalOpen(false)}
                className="text-2xl text-[#7A9580] hover:text-[#1A2614]"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-[#D4E8DA] bg-[#F0FAF3] p-4 text-center">
                <div className="mb-1 inline-block rounded-full bg-white px-4 py-1.5 text-sm font-black uppercase tracking-widest text-[#1B4332] shadow-sm">
                  WELCOME10
                </div>
                <p className="mt-2 text-sm font-semibold text-[#40916C]">10% off on total Cart value</p>
                <p className="mt-1 text-[11px] text-[#5A7059]">* Minimum order value: Rs. 1299 (excluding delivery)</p>
                <p className="mt-3 text-[10px] uppercase tracking-wider text-[#1B4332]">
                  Valid till 30th Apr, 2026
                </p>
                <div className="mt-4">
                  <Button
                    onClick={() => {
                      setCouponCode("WELCOME10");
                      setIsCouponModalOpen(false);
                    }}
                    className="w-full rounded-xl bg-[#1B4332] text-xs font-bold uppercase tracking-wider text-white hover:bg-[#2D6A4F]"
                  >
                    Apply Code
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
