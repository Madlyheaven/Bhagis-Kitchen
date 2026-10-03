"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { Dish } from "@/data/food-menu";

export type MeatType = "Chicken" | "Mutton" | "Prawns" | "Egg" | "Veg";

export const MEAT_OPTIONS: MeatType[] = [
  "Chicken",
  "Mutton",
  "Prawns",
  "Egg",
  "Veg",
];

export function getMeatType(dish: Dish): MeatType {
  if (dish.dietType === "veg") return "Veg";

  const searchableName = `${dish.id} ${dish.name}`.toLowerCase();
  if (searchableName.includes("mutton") || searchableName.includes("lamb")) {
    return "Mutton";
  }
  if (
    searchableName.includes("prawn") ||
    searchableName.includes("seafood")
  ) {
    return "Prawns";
  }
  if (
    searchableName.includes("egg") ||
    searchableName.includes("omelette")
  ) {
    return "Egg";
  }
  return "Chicken";
}

export function FilterDropdown<T extends string>({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: T[];
  selected: Set<T>;
  onToggle: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
          selected.size > 0
            ? "border-[#E23744] bg-[#FFF1F2] text-[#E23744]"
            : "border-[#E3E3E6] bg-white text-[#1C1C1C] hover:border-[#E23744] hover:text-[#E23744]"
        }`}
      >
        {label}
        {selected.size > 0 ? (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E23744] px-1 text-[9px] font-bold text-white">
            {selected.size}
          </span>
        ) : null}
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute left-0 top-full z-50 mt-2 min-w-[180px] overflow-hidden rounded-2xl border border-[#F0E6E7] bg-white py-2 shadow-[0_16px_38px_rgba(77,22,29,0.14)]"
        >
          {options.map((option) => {
            const checked = selected.has(option);
            return (
              <button
                key={option}
                type="button"
                role="menuitemcheckbox"
                aria-checked={checked}
                onClick={() => onToggle(option)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-xs font-medium text-[#1C1C1C] transition hover:bg-[#FFF5F5]"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                    checked
                      ? "border-[#E23744] bg-[#E23744]"
                      : "border-[#D8D8DC] bg-white"
                  }`}
                >
                  {checked ? <Check className="h-2.5 w-2.5 text-white" /> : null}
                </span>
                {option}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
