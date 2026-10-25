// Shared kitchen calendar. All ordering windows use India time.
export const SLOTS_PER_MEAL = 7;
export const LUNCH_DEADLINE_HOUR = 10;
export const DINNER_DEADLINE_HOUR = 17;
export const BOOKING_DAYS = 30;
const INDIA_OFFSET_MS = 330 * 60 * 1000;

export type MealType = "lunch" | "dinner";
export interface MealAvailability {
  capacity: number;
  remaining: number;
  open: boolean;
}
export interface SlotAvailability {
  date: string;
  meals: Record<MealType, MealAvailability>;
}

/** Only customer-facing availability leaves the server; reservation sources
 * remain internal to the capacity calculation. */
export function toPublicSlotAvailability(availability: SlotAvailability): SlotAvailability {
  const publicMeal = ({ capacity, remaining, open }: MealAvailability): MealAvailability =>
    ({ capacity, remaining, open });
  return {
    date: availability.date,
    meals: {
      lunch: publicMeal(availability.meals.lunch),
      dinner: publicMeal(availability.meals.dinner),
    },
  };
}
function indiaDate(now: Date): Date {
  return new Date(now.getTime() + INDIA_OFFSET_MS);
}
export function formatDateStr(date: Date): string {
  return indiaDate(date).toISOString().slice(0, 10);
}
export function todayStr(now = new Date()): string {
  return formatDateStr(now);
}
export function isBookableDate(dateStr: string, now = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const date = new Date(`${dateStr}T00:00:00+05:30`);
  if (!Number.isFinite(date.getTime()) || formatDateStr(date) !== dateStr) return false;
  const last = new Date(now.getTime() + (BOOKING_DAYS - 1) * 86_400_000);
  return dateStr >= todayStr(now) && dateStr <= todayStr(last);
}
export function isOrderingOpen(
  dateStr: string, meal: MealType, now = new Date(),
): boolean {
  if (!isBookableDate(dateStr, now)) return false;
  if (dateStr > todayStr(now)) return true;
  return indiaDate(now).getUTCHours() <
    (meal === "lunch" ? LUNCH_DEADLINE_HOUR : DINNER_DEADLINE_HOUR);
}
export interface Countdown {
  hours: number;
  minutes: number;
  seconds: number;
  closed: boolean;
}
export function getCountdown(meal: MealType, now = new Date()): Countdown {
  const hour = meal === "lunch" ? LUNCH_DEADLINE_HOUR : DINNER_DEADLINE_HOUR;
  const deadline = new Date(`${todayStr(now)}T${String(hour).padStart(2, "0")}:00:00+05:30`);
  const total = Math.floor((deadline.getTime() - now.getTime()) / 1000);
  if (total <= 0) return { hours: 0, minutes: 0, seconds: 0, closed: true };
  return {
    hours: Math.floor(total / 3600), minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60, closed: false,
  };
}
export interface DateOption {
  dateStr: string;
  label: string;
  shortLabel: string;
}
export function getAvailableDates(now = new Date()): DateOption[] {
  return Array.from({ length: BOOKING_DAYS }, (_, index) => {
    const date = new Date(now.getTime() + index * 86_400_000);
    const dateStr = formatDateStr(date);
    const label = date.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "short",
    });
    const shortLabel = index === 0 ? "Today" : index === 1 ? "Tomorrow" :
      date.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short",
      });
    return { dateStr, shortLabel, label: index < 2 ? `${shortLabel} — ${label}` : label };
  });
}
