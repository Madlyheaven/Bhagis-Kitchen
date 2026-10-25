"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, ChefHat, Clock3, RefreshCw, Sunrise, MoonStar } from "lucide-react";
import {
  getAvailableDates, getCountdown, isOrderingOpen, todayStr,
  type MealType, type SlotAvailability,
} from "@/lib/food/slots";

export interface SlotSelection {
  dateStr: string;
  dateLabel: string;
  meal: MealType;
}
interface SlotPickerProps {
  onSelectionChange: (selection: SlotSelection | null) => void;
  refreshKey?: number;
}

export function SlotPicker({ onSelectionChange, refreshKey = 0 }: SlotPickerProps) {
  const [now, setNow] = useState(() => new Date());
  const today = todayStr(now);
  const dates = useMemo(() => getAvailableDates(new Date(`${today}T00:00:00+05:30`)), [today]);
  const [requestedDate, setRequestedDate] = useState(() => todayStr());
  const date = dates.some((option) => option.dateStr === requestedDate)
    ? requestedDate : dates[0].dateStr;
  const selectedDate = dates.find((option) => option.dateStr === date)!;
  const [meal, setMeal] = useState<MealType | null>(null);
  const [snapshot, setSnapshot] = useState<SlotAvailability | null>(null);
  const [failedDate, setFailedDate] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let loading = false;
    async function refresh() {
      if (loading) return;
      loading = true;
      const requestController = new AbortController();
      const abortRequest = () => requestController.abort();
      controller.signal.addEventListener("abort", abortRequest, { once: true });
      const timeout = window.setTimeout(abortRequest, 10_000);
      try {
        const response = await fetch(`/api/food-orders/availability?date=${date}`, {
          cache: "no-store", signal: requestController.signal,
        });
        if (!response.ok) throw new Error("Availability unavailable");
        const data: SlotAvailability = await response.json();
        if (controller.signal.aborted) return;
        setSnapshot(data);
        setFailedDate(null);
      } catch {
        if (!controller.signal.aborted) setFailedDate(date);
      } finally {
        window.clearTimeout(timeout);
        controller.signal.removeEventListener("abort", abortRequest);
        loading = false;
      }
    }
    void refresh();
    const timer = window.setInterval(() => void refresh(), 20_000);
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [date, retry, refreshKey]);

  const availability = failedDate !== date && snapshot?.date === date ? snapshot : null;
  const chosen = meal && availability?.meals[meal];
  const selectable = !!(meal && chosen?.open && chosen.remaining > 0 && isOrderingOpen(date, meal, now));
  const dateLabel = selectedDate.label;
  useEffect(() => {
    onSelectionChange(selectable && meal ? { dateStr: date, dateLabel, meal } : null);
  }, [date, dateLabel, meal, selectable, onSelectionChange]);

  const countdown = meal && date === todayStr(now) ? getCountdown(meal, now) : null;
  const pad = (value: number) => String(value).padStart(2, "0");

  return (
    <div className="overflow-hidden rounded-2xl border border-[#F2D9D2] bg-[#FFFCF8]">
      <div className="flex items-start gap-3 bg-gradient-to-r from-[#FFF0E6] to-[#FFF7F1] p-4 sm:p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-[#B45132] shadow-sm"><ChefHat className="h-5 w-5" /></span>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A45034]">One cook. A little kitchen. Lots of love.</p>
          <p className="mt-1 font-serif text-xl font-bold text-[#39251E]">Freshly cooked, just for you</p>
          <p className="mt-1 text-xs leading-5 text-[#805F50]">Just 7 orders per meal, so every dish gets the care it deserves.</p>
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <label htmlFor="food-checkout-slot-control" className="flex items-center gap-2 text-xs font-bold text-[#62483C]">
          <CalendarDays className="h-4 w-4" /> When shall we cook for you?
        </label>
        <select
          id="food-checkout-slot-control"
          value={date}
          onChange={(event) => { setRequestedDate(event.target.value); setMeal(null); onSelectionChange(null); }}
          className="min-h-12 w-full min-w-0 rounded-xl border border-[#E8D8CC] bg-white px-3 text-sm font-semibold text-[#39251E] outline-none focus:border-[#E23744] focus:ring-2 focus:ring-[#FFE0E3]"
        >
          {dates.map((option) => <option key={option.dateStr} value={option.dateStr}>{option.label}</option>)}
        </select>

        <div role="group" aria-label="Choose lunch or dinner" className="grid grid-cols-2 gap-3">
          {(["lunch", "dinner"] as MealType[]).map((option) => {
            const data = availability?.meals[option];
            const closed = !isOrderingOpen(date, option, now) || data?.open === false;
            const full = data?.remaining === 0;
            const disabled = !data || closed || full;
            const selected = meal === option && !disabled;
            const held = data?.kitchenHeld ?? 0;
            const taken = data ? data.capacity - data.remaining - held : 0;
            const Icon = option === "lunch" ? Sunrise : MoonStar;
            return (
              <button key={option} type="button" disabled={disabled} aria-pressed={selected}
                onClick={() => { setMeal(option); onSelectionChange({ dateStr: date, dateLabel, meal: option }); }}
                className={`relative min-w-0 rounded-2xl border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E23744] sm:p-4 ${
                  selected ? "border-[#E23744] bg-white shadow-[0_6px_20px_rgba(226,55,68,0.1)]" :
                    disabled ? "border-[#EAE2DB] bg-[#F4F0EB]" : "border-[#EAE2DB] bg-white hover:border-[#E9A79F]"
                }`}
              >
                {selected && <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#E23744] text-white"><Check className="h-3 w-3" /></span>}
                <Icon className={`mb-2 h-6 w-6 ${option === "lunch" ? "text-[#D18B25]" : "text-[#7467A5]"}`} />
                <span className="block text-sm font-bold capitalize text-[#39251E]">{option}</span>
                <span className="mt-1 block text-[10px] text-[#806B5F]">Order by {option === "lunch" ? "10 AM" : "5 PM"} IST</span>
                <span className={`mt-3 block text-xs font-bold ${disabled ? "text-[#8C7C70]" : data.remaining <= 2 ? "text-[#C63836]" : "text-[#387451]"}`}>
                  {closed ? "Ordering closed" : failedDate === date ? "Availability unavailable" : !data ? "Checking availability…" : full ? "Fully booked" : `${data.remaining} of ${data.capacity} order slots left`}
                </span>
                <span aria-hidden="true" className="mt-2 flex gap-1">
                  {Array.from({ length: data?.capacity ?? 7 }, (_, index) => <span key={index} className={`h-2 min-w-0 flex-1 rounded-full ${!data ? "bg-[#E4DDD5]" : index < taken ? "bg-[#D57A79]" : index < taken + held ? "bg-[#D5A254]" : "bg-[#B9D8BF]"}`} />)}
                </span>
                {taken > 0 && <span className="mt-2 block text-[10px] text-[#9E6864]">{taken} booked / in checkout</span>}
                {held > 0 && <span className="mt-2 block text-[10px] text-[#92713D]">{held} kitchen reserved</span>}
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="text-xs leading-5">
          {failedDate === date ? (
            <div role="alert" className="rounded-xl bg-[#FFF0EB] p-3 text-[#9E3C2F]">
              We couldn’t check the kitchen just now. Please retry before choosing a meal.
              <button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-2 flex items-center gap-1 font-bold underline"><RefreshCw className="h-3 w-3" /> Check availability</button>
            </div>
          ) : availability && !["lunch", "dinner"].some((value) => { const meal = value as MealType; return availability.meals[meal].open && availability.meals[meal].remaining > 0 && isOrderingOpen(date, meal, now); }) ? (
            <p className="rounded-xl bg-[#F3EAE0] p-3 text-[#705344]">We’re not taking any more orders for this date. Choose another day above — we’d love to cook for you.</p>
          ) : selectable ? (
            <p className="flex items-center gap-2 text-[#387451]"><Check className="h-4 w-4 shrink-0" /> {meal === "lunch" ? "Lunch" : "Dinner"} selected. Your order slot is reserved when payment checkout starts.</p>
          ) : <p className="text-[#806B5F]">Pick an available meal above. You can pre-book up to 30 days ahead.</p>}
        </div>

        {countdown && selectable && !countdown.closed && <div className="flex items-center gap-2 rounded-xl bg-[#39251E] px-3 py-2.5 text-xs text-[#FFF5E8]">
          <Clock3 className="h-4 w-4 shrink-0 text-[#E8BB78]" />
          <span>Orders close in <span className="font-mono font-bold">{pad(countdown.hours)}:{pad(countdown.minutes)}:{pad(countdown.seconds)}</span></span>
        </div>}
        <p className="border-t border-[#EDDFD2] pt-3 text-[10px] leading-4 text-[#8C7769]">Availability includes orders and checkouts in progress. We keep a few order slots for kitchen prep, so every meal gets the care it deserves.</p>
      </div>
    </div>
  );
}
