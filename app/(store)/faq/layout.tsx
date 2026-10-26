import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | Bhagi's Kitchen",
  description:
    "Find answers about Bhagi's Kitchen's fresh food, Shelf Collection, delivery, payments and ordering.",
  alternates: { canonical: "/faq" },
};

export default function FaqLayout({ children }: { children: ReactNode }) {
  return children;
}
