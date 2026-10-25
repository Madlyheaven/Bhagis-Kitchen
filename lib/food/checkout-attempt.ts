"use client";

const STORAGE_KEY = "bhagis-food-checkout-attempt";
let fallback: { hash: string; key: string } | null = null;

/** Resume the same payable order after dismissal or refresh, without taking
 * another kitchen place. Only a request hash and random key are stored. */
export async function getFoodCheckoutAttempt(payload: unknown): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(payload)));
  const hash = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (saved?.hash === hash && typeof saved.key === "string") return saved.key;
  } catch { /* Memory fallback keeps payment retry available if storage is blocked. */ }
  if (fallback?.hash === hash) return fallback.key;
  const attempt = { hash, key: crypto.randomUUID() };
  fallback = attempt;
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(attempt)); } catch { /* Optional persistence. */ }
  return attempt.key;
}

export function clearFoodCheckoutAttempt(): void {
  fallback = null;
  try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* Optional persistence. */ }
}
