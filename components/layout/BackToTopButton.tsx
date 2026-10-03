"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";
import { useAppMode } from "@/lib/app-mode";

export function BackToTopButton() {
  const [visible, setVisible] = useState(false);
  const { isRedZone } = useAppMode();

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fixed bottom-36 right-4 z-40 flex h-9 w-9 items-center justify-center rounded-full text-white shadow-lg transition-colors duration-300 sm:bottom-44 sm:right-6 ${
        isRedZone
          ? "bg-[#E23744] hover:bg-[#C62835]"
          : "bg-[#1B4332] hover:bg-[#2D6A4F]"
      }`}
      aria-label="Back to top"
    >
      <ChevronUp className="h-4 w-4" />
    </button>
  );
}
