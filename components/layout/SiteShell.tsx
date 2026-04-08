"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnnouncementBar } from "./AnnouncementBar";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { WhatsAppButton } from "./WhatsAppButton";
import { BackToTopButton } from "./BackToTopButton";
import { CartProvider } from "@/components/store/CartProvider";

type Props = {
  children: ReactNode;
};

export function SiteShell({ children }: Props) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/(admin") || pathname.startsWith("/admin");

  return (
    <CartProvider>
      <div className="flex min-h-screen flex-col bg-[#FFFDF7] text-[#1A2614]">
        <AnnouncementBar />
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
        {!isAdmin && <WhatsAppButton />}
        <BackToTopButton />
      </div>
    </CartProvider>
  );
}
