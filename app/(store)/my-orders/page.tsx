import type { Metadata } from "next";
import { MyOrdersView } from "@/features/my-orders/components/MyOrdersView";

export const metadata: Metadata = {
  title: "My Orders | Bhagi's Kitchen",
  description:
    "View orders from your current Bhagi's Kitchen store, with an optional combined history.",
  robots: { index: false, follow: false },
};

export default function MyOrdersPage() {
  return <MyOrdersView />;
}
