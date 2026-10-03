"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { WhatsAppButton } from "./WhatsAppButton";
import { MenuCatalog } from "./MenuCatalog";
import { BackToTopButton } from "./BackToTopButton";
import { CartProvider } from "@/components/store/CartProvider";
import { AppModeProvider, useAppMode } from "@/lib/app-mode";
import { FoodCartProvider } from "@/lib/food/cart";
import {
  StoreTransitionProvider,
  useStoreTransition,
} from "@/lib/store-transition";
import { StoreReveal } from "./StoreReveal";
import { StoreSwitch } from "./StoreSwitch";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
};

function ShellInner({ children }: Props) {
  const pathname = usePathname();
  const { isRedZone } = useAppMode();
  const { transition } = useStoreTransition();
  const isAdmin =
    pathname.startsWith("/(admin") || pathname.startsWith("/admin");

  // Admin pages get a clean, distraction-free shell — no announcement bar,
  // nav, footer, or floating buttons. Only the admin layout header is shown.
  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <div
        data-store-shell
        aria-busy={Boolean(transition)}
        className={cn(
          "flex min-h-screen flex-col text-[#1A2614] transition-colors duration-500",
          isRedZone ? "food-theme bg-[#F6F8F5]" : "bg-[#F9F5ED]",
        )}
      >
        <div className="sticky top-0 z-50">
          <StoreSwitch />
          <Navbar />
        </div>
        <main className="flex-1">
          <StoreReveal>{children}</StoreReveal>
        </main>
        <Footer />
        <MenuCatalog />
        <WhatsAppButton />
        <BackToTopButton />
      </div>
    </>
  );
}

export function SiteShell({ children }: Props) {
  return (
    <AppModeProvider>
      <FoodCartProvider>
        <CartProvider>
          <StoreTransitionProvider>
            <ShellInner>{children}</ShellInner>
          </StoreTransitionProvider>
        </CartProvider>
      </FoodCartProvider>
    </AppModeProvider>
  );
}
