"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { ChevronDown, CircleHelp, Leaf, PackageCheck, ShieldCheck } from "lucide-react";

type ProductAccordionItem = {
  id: string;
  label: string;
  icon: ReactNode;
  content: ReactNode;
};

type ProductAccordionsProps = {
  healthBenefits?: ReactNode | null;
  howToUse: ReactNode;
  ingredients: ReactNode;
  storageInfo: ReactNode;
};

export function ProductAccordions({
  healthBenefits,
  howToUse,
  ingredients,
  storageInfo,
}: ProductAccordionsProps) {
  const [openId, setOpenId] = useState("");

  const items: ProductAccordionItem[] = [
    {
      id: "health",
      label: "Health Benefits",
      icon: <ShieldCheck className="h-4 w-4" />,
      content: healthBenefits,
    },
    {
      id: "how-to-use",
      label: "How To Use",
      icon: <CircleHelp className="h-4 w-4" />,
      content: howToUse,
    },
    {
      id: "ingredients",
      label: "Ingredients",
      icon: <Leaf className="h-4 w-4" />,
      content: ingredients,
    },
    {
      id: "storage",
      label: "Storage Info",
      icon: <PackageCheck className="h-4 w-4" />,
      content: storageInfo,
    },
  ].filter((item) => item.content != null);

  return (
    <div className="rounded-[30px] border border-[#D4E8DA] bg-white px-5 py-3 shadow-[0_18px_45px_rgba(27,67,50,0.06)] sm:px-7">
      {items.map((item) => {
        const isOpen = item.id === openId;

        return (
          <div key={item.id} className="border-b border-[#E6EFE8] last:border-b-0">
            <button
              type="button"
              onClick={() => setOpenId(isOpen ? "" : item.id)}
              className="flex w-full items-center justify-between gap-4 py-4 text-left"
            >
              <span className="flex items-center gap-3 text-[#101A0D]">
                <span className="text-[#1B4332]">{item.icon}</span>
                <span className="text-sm font-semibold">{item.label}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#1B4332] transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isOpen ? (
              <div className="pb-4 pl-7 text-xs leading-5 text-[#5A7059] sm:pl-10">
                {item.content}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
