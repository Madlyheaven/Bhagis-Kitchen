// ─── Bhagi's Kitchen — Fresh Food Slot System ─────────────────────────────────
// Slots are tracked in sessionStorage (key per calendar date).
// Replace with a server-side store once a backend is added.

export const SLOTS_PER_MEAL = 10; // 10 lunch + 10 dinner = 20/day
export const LUNCH_DEADLINE_HOUR = 10; // orders accepted until 10:00 AM
export const DINNER_DEADLINE_HOUR = 17; // orders accepted until 6:00 PM

export type MealType = "lunch" | "dinner";

export interface SlotData {
  lunch: number; // # of slots booked
  dinner: number;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** "YYYY-MM-DD" in local time */
export function formatDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Today's date string */
export function todayStr(): string {
  return formatDateStr(new Date());
}

// ── Storage ───────────────────────────────────────────────────────────────────

function key(dateStr: string) {
  return `bhagis_slots_${dateStr}`;
}

export function getSlotData(dateStr: string): SlotData {
  if (typeof window === "undefined") return { lunch: 0, dinner: 0 };
  try {
    const raw = sessionStorage.getItem(key(dateStr));
    if (!raw) return { lunch: 0, dinner: 0 };
    return JSON.parse(raw) as SlotData;
  } catch {
    return { lunch: 0, dinner: 0 };
  }
}

export function getRemainingSlots(dateStr: string, meal: MealType): number {
  const data = getSlotData(dateStr);
  return Math.max(0, SLOTS_PER_MEAL - data[meal]);
}

/**
 * Attempts to book a slot. Returns true on success, false if already full.
 * Call this ONLY when user taps "Order via WhatsApp".
 */
export function bookSlot(dateStr: string, meal: MealType): boolean {
  const data = getSlotData(dateStr);
  if (data[meal] >= SLOTS_PER_MEAL) return false;
  try {
    sessionStorage.setItem(
      key(dateStr),
      JSON.stringify({ ...data, [meal]: data[meal] + 1 }),
    );
    return true;
  } catch {
    return false;
  }
}

// ── Ordering window ───────────────────────────────────────────────────────────

/**
 * Returns true if the kitchen is still accepting this meal type for the
 * given date. Future dates are always open. Today is gated by the deadline.
 */
export function isOrderingOpen(dateStr: string, meal: MealType): boolean {
  if (dateStr > todayStr()) return true; // future date — always open
  if (dateStr < todayStr()) return false; // past date — closed
  // Today — check wall-clock time
  const hour = new Date().getHours();
  return meal === "lunch"
    ? hour < LUNCH_DEADLINE_HOUR
    : hour < DINNER_DEADLINE_HOUR;
}

// ── Countdown ─────────────────────────────────────────────────────────────────

export interface Countdown {
  hours: number;
  minutes: number;
  seconds: number;
  /** True when we are past today's deadline (only meaningful for today) */
  closed: boolean;
}

/** How long until today's deadline for this meal type */
export function getCountdown(meal: MealType): Countdown {
  const now = new Date();
  const deadline = new Date(now);
  deadline.setHours(
    meal === "lunch" ? LUNCH_DEADLINE_HOUR : DINNER_DEADLINE_HOUR,
    0,
    0,
    0,
  );
  const diff = deadline.getTime() - now.getTime();
  if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, closed: true };
  const tot = Math.floor(diff / 1000);
  return {
    hours: Math.floor(tot / 3600),
    minutes: Math.floor((tot % 3600) / 60),
    seconds: tot % 60,
    closed: false,
  };
}

// ── Rolling date list (30 days from today) ────────────────────────────────────

export interface DateOption {
  dateStr: string;
  label: string; // Human-readable label for the dropdown
  shortLabel: string; // Short version e.g. "Today" / "Tomorrow" / "Mon 21"
}

export function getAvailableDates(): DateOption[] {
  const result: DateOption[] = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  for (let i = 0; i < 30; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const dateStr = formatDateStr(d);
    const dayName = d.toLocaleDateString("en-IN", { weekday: "long" });
    const dateNum = d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });

    let label: string;
    let shortLabel: string;
    if (i === 0) {
      label = `Today — ${dayName}, ${dateNum}`;
      shortLabel = "Today";
    } else if (i === 1) {
      label = `Tomorrow — ${dayName}, ${dateNum}`;
      shortLabel = "Tomorrow";
    } else {
      label = `${dayName}, ${dateNum}`;
      shortLabel = d.toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    }
    result.push({ dateStr, label, shortLabel });
  }
  return result;
}
