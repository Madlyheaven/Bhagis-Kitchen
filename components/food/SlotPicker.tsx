"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Clock, AlertTriangle, Calendar } from "lucide-react";
import {
  getAvailableDates,
  getCountdown,
  isOrderingOpen,
  todayStr,
  type DateOption,
  type MealType,
} from "@/lib/food/slots";

export interface SlotSelection {
  dateStr: string;
  dateLabel: string;
  meal: MealType;
}

interface SlotPickerProps {
  whatsappNumber: string;
  onSelectionChange: (sel: SlotSelection | null) => void;
}

// ── Countdown hook ────────────────────────────────────────────────────────────
function useCountdown(meal: MealType) {
  const [cd, setCd] = useState(() => getCountdown(meal));
  useEffect(() => {
    const id = setInterval(() => setCd(getCountdown(meal)), 1000);
    return () => clearInterval(id);
  }, [meal]);
  return cd;
}

// ── Main component ────────────────────────────────────────────────────────────
export function SlotPicker({
  whatsappNumber,
  onSelectionChange,
}: SlotPickerProps) {
  const [dates] = useState<DateOption[]>(() => getAvailableDates());
  const [requestedDateStr, setDateStr] = useState(dates[0].dateStr);
  const [requestedMeal, setMeal] = useState<MealType>("lunch");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const requestedDateIsToday = requestedDateStr === todayStr();
  const requestedLunchOpen = isOrderingOpen(requestedDateStr, "lunch");
  const requestedDinnerOpen = isOrderingOpen(requestedDateStr, "dinner");
  const shouldAdvanceDate =
    requestedDateIsToday &&
    !requestedLunchOpen &&
    !requestedDinnerOpen &&
    dates.length > 1;
  const dateStr = shouldAdvanceDate ? dates[1].dateStr : requestedDateStr;
  const isToday = dateStr === todayStr();
  const lunchOpen = isOrderingOpen(dateStr, "lunch");
  const dinnerOpen = isOrderingOpen(dateStr, "dinner");
  const meal =
    isToday && requestedMeal === "lunch" && !lunchOpen && dinnerOpen
      ? "dinner"
      : requestedMeal;
  const currentMealOpen = meal === "lunch" ? lunchOpen : dinnerOpen;
  const countdownToday = useCountdown(meal);

  const selectedDate = dates.find((d) => d.dateStr === dateStr)!;

  // Notify parent whenever selection changes
  useEffect(() => {
    if (!currentMealOpen) {
      onSelectionChange(null);
    } else {
      onSelectionChange({
        dateStr,
        dateLabel: selectedDate.label,
        meal,
      });
    }
  }, [
    dateStr,
    meal,
    currentMealOpen,
    selectedDate.dateStr,
    selectedDate.label,
    onSelectionChange,
  ]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const pad = (n: number) => String(n).padStart(2, "0");

  const overflowWhatsApp = (reason: "full" | "closed") => {
    const meal_label = meal === "lunch" ? "Lunch" : "Dinner";
    let msg = "";
    if (reason === "full") {
      msg = encodeURIComponent(
        `Hi! All ${meal_label} slots are full for ${selectedDate.shortLabel} but I'd still like to place an order.\n\nI understand it might get delayed.\n\nPlease let me know if you can accommodate. Thank you! 🙏`,
      );
    } else {
      msg = encodeURIComponent(
        `Hi! I know the ordering window for ${meal_label} is closed for today, but I'd like to place an urgent order.\n\nPlease let me know if you can accommodate. Thank you! 🙏`,
      );
    }
    return `https://wa.me/${whatsappNumber}?text=${msg}`;
  };

  return (
    <div className="rounded-2xl border border-[#FFE0E3] bg-gradient-to-br from-[#FFF5F6] to-white p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E23744]">
          <Calendar className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="text-sm font-bold text-[#1C1C1C]">
            Choose Your Delivery Slot
          </p>
          <p className="text-[10px] text-[#9A9A9A]">
            Pre-book up to 30 days in advance
          </p>
        </div>
      </div>

      {/* ── Date Selector (rolling dropdown) ── */}
      <div ref={dropdownRef} className="relative">
        <button
          id="food-checkout-slot-control"
          type="button"
          onClick={() => setIsDropdownOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-[#E9E9EB] bg-white px-4 py-3 text-sm font-semibold text-[#1C1C1C] shadow-sm transition hover:border-[#E23744]"
        >
          <span className="flex items-center gap-2">
            <span className="text-base">📅</span>
            {selectedDate.label}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[#696969] transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
          />
        </button>

        {isDropdownOpen && (
          <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[#E9E9EB] bg-white shadow-xl">
            {dates.map((d) => (
              <button
                key={d.dateStr}
                type="button"
                onClick={() => {
                  setDateStr(d.dateStr);
                  setIsDropdownOpen(false);
                }}
                className={`flex w-full items-center px-4 py-2.5 text-left text-sm transition hover:bg-[#FFF5F6] ${
                  d.dateStr === dateStr
                    ? "bg-[#FFF1F2] font-bold text-[#E23744]"
                    : "text-[#1C1C1C]"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Meal Type Tabs ── */}
      <div className="grid grid-cols-2 gap-2">
        {(["lunch", "dinner"] as MealType[]).map((m) => {
          const open = isOrderingOpen(dateStr, m);
          const selected = meal === m;
          const isClosedToday = !open && isToday;
          const isActive = selected && !isClosedToday;

          return (
            <button
              key={m}
              type="button"
              disabled={isClosedToday}
              onClick={() => (!isClosedToday ? setMeal(m) : undefined)}
              className={`relative flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition ${
                isActive
                  ? "border-[#E23744] bg-[#E23744] text-white shadow-md shadow-[#E23744]/20"
                  : isClosedToday
                    ? "border-[#E9E9EB] bg-[#F8F8F8] text-[#BBBBBB] cursor-not-allowed opacity-60"
                    : "border-[#E9E9EB] bg-white text-[#1C1C1C] hover:border-[#E23744]"
              }`}
            >
              <span className="text-xl mb-1">
                {m === "lunch" ? "🌞" : "🌙"}
              </span>
              <span className="text-sm font-bold capitalize">{m}</span>
              <span
                className={`text-[10px] mt-0.5 ${isActive ? "text-white/80" : "text-[#9A9A9A]"}`}
              >
                {m === "lunch" ? "Order by 10 AM" : "Order by  5 PM"}
              </span>
              {isClosedToday ? (
                <span className="mt-1 text-[10px] font-semibold text-[#E23744]">
                  Closed today
                </span>
              ) : (
                <span
                  className={`mt-1 text-[10px] font-semibold ${isActive ? "text-white/90" : "text-[#43A047]"}`}
                >
                  Available
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Countdown timer (only for today) ── */}
      {isToday && currentMealOpen && !countdownToday.closed && (
        <div className="flex items-center gap-2 rounded-xl bg-[#1C1C1C] px-4 py-2.5">
          <Clock className="h-4 w-4 shrink-0 text-[#E23744]" />
          <p className="text-xs text-white">
            <span className="font-semibold text-[#FFB3B8]">
              Order window closes in
            </span>{" "}
            <span className="font-mono font-bold text-white">
              {pad(countdownToday.hours)}:{pad(countdownToday.minutes)}:
              {pad(countdownToday.seconds)}
            </span>
          </p>
        </div>
      )}

      {/* ── Notifications ── */}
      {!currentMealOpen && isToday && !shouldAdvanceDate && (
        <UrgentOrderBanner
          meal={meal}
          dateLabel={selectedDate.shortLabel}
          overflowUrl={overflowWhatsApp("closed")}
          reason="closed"
        />
      )}
    </div>
  );
}

// ── Urgent Order / Full Capacity Notification ──────────────────────────────
function UrgentOrderBanner({
  meal,
  dateLabel,
  overflowUrl,
  reason,
}: {
  meal: MealType;
  dateLabel: string;
  overflowUrl: string;
  reason: "full" | "closed";
}) {
  return (
    <div className="rounded-xl border border-[#FFE0B2] bg-[#FFF8F0] p-4 space-y-3">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B35]" />
        <div>
          <p className="text-sm font-bold text-[#7A3500]">
            {reason === "full"
              ? `Oh Oo… We are at max capacity ${meal === "lunch" ? "🌞" : "🌙"} ${dateLabel}!`
              : `Order window closed for ${meal === "lunch" ? "🌞 Lunch" : "🌙 Dinner"} today!`}
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#A05000]">
            {reason === "full"
              ? `All ${meal} slots are full. Still want to order? You can reach us directly on WhatsApp — but please note, the order might get delayed.`
              : `Want to order Urgent? Contact us on whatsapp and we will check if we can serve you.`}
          </p>
        </div>
      </div>
      <a
        href={overflowUrl}
        target="_blank"
        rel="noreferrer"
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-3 text-sm font-bold text-white shadow transition hover:bg-[#1ebe5d] active:scale-95"
      >
        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
          <path d="M12 0C5.373 0 0 5.373 0 12c0 2.117.554 4.104 1.523 5.83L.057 23.886a.5.5 0 0 0 .606.61l6.198-1.42A11.945 11.945 0 0 0 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.807 9.807 0 0 1-5.026-1.38l-.36-.214-3.732.855.883-3.62-.235-.373A9.818 9.818 0 0 1 2.182 12C2.182 6.57 6.57 2.182 12 2.182S21.818 6.57 21.818 12 17.43 21.818 12 21.818z" />
        </svg>
        {reason === "full"
          ? "Still want to order? Click here →"
          : "Order Urgent via WhatsApp →"}
      </a>
    </div>
  );
}
