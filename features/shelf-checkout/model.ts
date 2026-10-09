export const INDIAN_STATES = [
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
] as const;

export const CHECKOUT_FORM_STORAGE_KEY = "bhagis_checkout_form";

export const DEFAULT_CHECKOUT_FORM = {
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

export type CheckoutForm = typeof DEFAULT_CHECKOUT_FORM;

export type FirstBuyEligibilityState = {
  phone: string;
  status: "idle" | "checking" | "eligible" | "ineligible" | "error";
  message: string;
};

export function getStoredCheckoutForm(): CheckoutForm {
  if (typeof window === "undefined") return DEFAULT_CHECKOUT_FORM;

  try {
    const stored = window.sessionStorage.getItem(CHECKOUT_FORM_STORAGE_KEY);
    return stored
      ? { ...DEFAULT_CHECKOUT_FORM, ...JSON.parse(stored) }
      : DEFAULT_CHECKOUT_FORM;
  } catch {
    return DEFAULT_CHECKOUT_FORM;
  }
}
