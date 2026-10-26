import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bhagi's Kitchen | Fresh Andhra Meals & Handcrafted Foods",
  description:
    "Order fresh Andhra pulavs, curries and starters for local delivery in Hyderabad. Explore Bhagi's Kitchen's handcrafted sweets, snacks and other Shelf Collection products.",
  alternates: { canonical: "/" },
};

// Home surfaces live in SiteShell so warming and revealing never remount them.
export default function HomePage() {
  return null;
}
