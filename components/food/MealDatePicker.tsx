"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import type { DateOption } from "@/lib/food/slots";

interface MealDatePickerProps {
  dates: DateOption[];
  value: string;
  onChange: (date: string) => void;
}

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const asDate = (value: string) => new Date(`${value}T00:00:00Z`);
const dateKey = (value: Date) => value.toISOString().slice(0, 10);
const shiftMonth = (month: string, amount: number) => {
  const result = asDate(`${month}-01`);
  result.setUTCMonth(result.getUTCMonth() + amount);
  return dateKey(result).slice(0, 7);
};

export function MealDatePicker({ dates, value, onChange }: MealDatePickerProps) {
  const [open, setOpen] = useState(false);
  const [requestedMonth, setRequestedMonth] = useState(() => value.slice(0, 7));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const panelId = useId();
  const headingId = useId();
  const firstDate = dates[0].dateStr;
  const lastDate = dates[dates.length - 1].dateStr;
  const firstMonth = firstDate.slice(0, 7);
  const lastMonth = lastDate.slice(0, 7);
  const month = requestedMonth < firstMonth ? firstMonth : requestedMonth > lastMonth ? lastMonth : requestedMonth;
  const selected = dates.find((date) => date.dateStr === value) ?? dates[0];
  const allowed = new Set(dates.map((date) => date.dateStr));
  const monthStart = asDate(`${month}-01`);
  const monthLabel = monthStart.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
  const daysInMonth = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  const offset = monthStart.getUTCDay();
  const weeks = Math.ceil((offset + daysInMonth) / 7);
  const tabDate = selected.dateStr.startsWith(month) ? selected.dateStr : dates.find((date) => date.dateStr.startsWith(month))!.dateStr;

  useEffect(() => {
    if (!open) return;
    if (pendingFocus.current) {
      rootRef.current?.querySelector<HTMLButtonElement>(`[data-date="${pendingFocus.current}"]`)?.focus();
      pendingFocus.current = null;
    }
  }, [open, month]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function moveFocus(event: KeyboardEvent<HTMLButtonElement>, current: string) {
    const next = asDate(current);
    if (event.key === "ArrowLeft") next.setUTCDate(next.getUTCDate() - 1);
    else if (event.key === "ArrowRight") next.setUTCDate(next.getUTCDate() + 1);
    else if (event.key === "ArrowUp") next.setUTCDate(next.getUTCDate() - 7);
    else if (event.key === "ArrowDown") next.setUTCDate(next.getUTCDate() + 7);
    else if (event.key === "Home") next.setUTCDate(next.getUTCDate() - next.getUTCDay());
    else if (event.key === "End") next.setUTCDate(next.getUTCDate() + 6 - next.getUTCDay());
    else if (event.key === "PageUp" || event.key === "PageDown") {
      const day = next.getUTCDate();
      next.setUTCDate(1);
      next.setUTCMonth(next.getUTCMonth() + (event.key === "PageUp" ? -1 : 1));
      const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
      next.setUTCDate(Math.min(day, lastDay));
    } else return;
    event.preventDefault();
    const target = dateKey(next) < firstDate ? firstDate : dateKey(next) > lastDate ? lastDate : dateKey(next);
    const button = rootRef.current?.querySelector<HTMLButtonElement>(`[data-date="${target}"]`);
    if (button) button.focus();
    else {
      pendingFocus.current = target;
      setRequestedMonth(target.slice(0, 7));
    }
  }

  return (
    <div ref={rootRef} onKeyDown={(event) => { if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); close(); } }}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <button ref={triggerRef} id="food-checkout-slot-control" type="button" aria-label={`Choose cooking date: ${selected.label}`} aria-expanded={open} aria-controls={panelId}
        onClick={() => {
          if (open) setOpen(false);
          else { pendingFocus.current = selected.dateStr; setRequestedMonth(selected.dateStr.slice(0, 7)); setOpen(true); }
        }}
        className={`flex min-h-12 w-full min-w-0 items-center gap-2 rounded-xl border bg-white px-3 py-3 text-left text-sm font-semibold text-[#39251E] outline-none transition focus-visible:ring-2 focus-visible:ring-[#E23744] focus-visible:ring-offset-2 ${open ? "border-[#E23744]" : "border-[#E8D8CC] hover:border-[#DB9B8B]"}`}>
        <CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0 text-[#B45132]" />
        <span className="min-w-0 flex-1 leading-5">{selected.label}</span>
        <ChevronDown aria-hidden="true" className={`h-4 w-4 shrink-0 text-[#805F50] transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && <section id={panelId} aria-labelledby={headingId} className="mt-2 overflow-hidden rounded-2xl border border-[#EFDCD0] bg-white shadow-[0_8px_24px_rgba(98,72,60,0.08)]">
        <div className="flex items-center justify-between gap-1 bg-[#FFF4EC] px-2 py-2">
          <button type="button" aria-label="Previous month" disabled={month === firstMonth} onClick={() => setRequestedMonth(shiftMonth(month, -1))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#805F50] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#E23744] disabled:pointer-events-none disabled:opacity-25">
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <h3 id={headingId} aria-live="polite" className="text-sm font-bold text-[#62483C]">{monthLabel}</h3>
          <button type="button" aria-label="Next month" disabled={month === lastMonth} onClick={() => setRequestedMonth(shiftMonth(month, 1))}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#805F50] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#E23744] disabled:pointer-events-none disabled:opacity-25">
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <div className="p-2">
          <table className="w-full table-fixed border-separate border-spacing-1 text-center" aria-label={monthLabel}>
            <thead><tr>{weekdays.map((day) => <th key={day} scope="col" aria-label={day} className="pb-1 text-[10px] font-semibold text-[#9A8172]">{day.slice(0, 2)}</th>)}</tr></thead>
            <tbody>{Array.from({ length: weeks }, (_, week) => <tr key={week}>
              {weekdays.map((day, weekday) => {
                const number = week * 7 + weekday - offset + 1;
                if (number < 1 || number > daysInMonth) return <td key={day} />;
                const key = `${month}-${String(number).padStart(2, "0")}`;
                const enabled = allowed.has(key);
                const isSelected = key === selected.dateStr;
                const isToday = key === firstDate;
                return <td key={day} className="p-0">
                  <button type="button" data-date={key} disabled={!enabled} tabIndex={key === tabDate ? 0 : -1}
                    aria-label={asDate(key).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                    aria-pressed={isSelected} aria-current={isToday ? "date" : undefined}
                    onKeyDown={(event) => moveFocus(event, key)}
                    onClick={() => { if (key !== selected.dateStr) onChange(key); close(); }}
                    className={`relative flex min-h-9 w-full items-center justify-center rounded-lg py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#E23744] ${isSelected ? "bg-[#E23744] text-white shadow-sm" : !enabled ? "text-[#D0C5BB]" : isToday ? "bg-[#FFF0E6] text-[#A45034] hover:bg-[#FFE2D0]" : "text-[#62483C] hover:bg-[#FFF0E6]"}`}>
                    {number}
                    {isToday && <span aria-hidden="true" className={`absolute bottom-1 h-1 w-1 rounded-full ${isSelected ? "bg-white" : "bg-[#B45132]"}`} />}
                  </button>
                </td>;
              })}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="border-t border-[#F2E8E0] px-3 py-2.5 text-center text-[10px] leading-4 text-[#8C7769]">Choose today or any of the next 29 days.</p>
      </section>}
    </div>
  );
}
