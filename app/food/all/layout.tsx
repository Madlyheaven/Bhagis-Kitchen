import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Fresh Food Menu | Bhagi's Kitchen",
  description:
    "Explore Bhagi's Kitchen's freshly made Andhra pulavs, curries, starters and combos for local delivery in Hyderabad.",
  alternates: { canonical: "/food/all" },
};

export default function FoodMenuLayout({ children }: { children: ReactNode }) {
  return children;
}
