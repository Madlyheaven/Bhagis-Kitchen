"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnnouncementBar } from "./AnnouncementBar";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { WhatsAppButton } from "./WhatsAppButton";
import { BackToTopButton } from "./BackToTopButton";
import { CartProvider } from "@/components/store/CartProvider";
import { AppModeProvider, useAppMode } from "@/lib/app-mode";
import { FoodCartProvider } from "@/lib/food/cart";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
};

function ShellInner({ children }: Props) {
  const pathname = usePathname();
  const { isRedZone, setMode } = useAppMode();
  const isAdmin = pathname.startsWith("/(admin") || pathname.startsWith("/admin");
  const isFoodRoute = pathname.startsWith("/food");
  const isFoodTheme = isRedZone || isFoodRoute;

  useEffect(() => {
    if (isFoodRoute && !isRedZone) setMode("red");
  }, [isFoodRoute, isRedZone, setMode]);

  // Admin pages get a clean, distraction-free shell — no announcement bar,
  // nav, footer, or floating buttons. Only the admin layout header is shown.
  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <div
      className={cn(
        "flex min-h-screen flex-col text-[#1A2614] transition-colors duration-500",
        isFoodTheme ? "food-theme bg-[#F6F8F5]" : "bg-[#F9F5ED]"
      )}
    >
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppButton />
      <BackToTopButton />
    </div>
  );
}

export function SiteShell({ children }: Props) {
  return (
    <AppModeProvider>
      <FoodCartProvider>
        <CartProvider>
          <ShellInner>{children}</ShellInner>
        </CartProvider>
      </FoodCartProvider>
    </AppModeProvider>
  );
}
