export type CheckoutValidationField = "slot" | "delivery" | "name" | "phone";

export function getFoodCheckoutIssues(details: {
  slotSelected: boolean;
  deliveryConfirmed: boolean;
  name: string;
  phone: string;
}): Array<{ field: CheckoutValidationField; message: string }> {
  const issues: Array<{ field: CheckoutValidationField; message: string }> = [];
  if (!details.slotSelected) issues.push({ field: "slot", message: "Choose an available lunch or dinner slot." });
  if (!details.deliveryConfirmed) issues.push({ field: "delivery", message: "Choose pickup or confirm your delivery location." });
  if (!details.name.trim()) issues.push({ field: "name", message: "Enter your name." });
  if (!/^\d{10}$/.test(details.phone)) issues.push({ field: "phone", message: "Enter a valid 10-digit mobile number." });
  return issues;
}
