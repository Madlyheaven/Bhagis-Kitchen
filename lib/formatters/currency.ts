const amountFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const wholeAmountFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

export function formatIndianAmount(value: number) {
  return amountFormatter.format(value);
}

export function formatWholeIndianAmount(value: number) {
  return wholeAmountFormatter.format(value);
}

export function formatInr(value: number) {
  return inrFormatter.format(value);
}
