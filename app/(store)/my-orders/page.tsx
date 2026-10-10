import type { Metadata } from "next";
import { MyOrdersView } from "@/features/my-orders/components/MyOrdersView";

export const metadata: Metadata = {
  title: "My Orders | Bhagi's Kitchen",
  description:
    "View your Shelf Collection and Pulavs & Curries orders in one secure place.",
};

export default function MyOrdersPage() {
  return <MyOrdersView />;
}
