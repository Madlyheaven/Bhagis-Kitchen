import { normalizeCustomerPhone } from "./customer-access-token";

const CUSTOMER_ORDER_ACCESS_STORAGE_KEY = "bhagis_customer_order_access";
const LEGACY_FOOD_TOKEN_KEY = "bhagis_food_reward_wallet_token";
const LEGACY_FOOD_PHONE_KEY = "bhagis_food_reward_wallet_phone";

type StoredTokens = Record<string, string>;

function readStoredTokens(): StoredTokens {
  if (typeof window === "undefined") return {};
  try {
    const stored = window.localStorage.getItem(
      CUSTOMER_ORDER_ACCESS_STORAGE_KEY,
    );
    return stored ? (JSON.parse(stored) as StoredTokens) : {};
  } catch {
    return {};
  }
}

export function saveCustomerOrderAccess(rawPhone: string, token: string): void {
  if (typeof window === "undefined" || !token) return;
  const phone = normalizeCustomerPhone(rawPhone);
  if (!phone) return;

  try {
    const tokens = readStoredTokens();
    tokens[phone] = token;
    window.localStorage.setItem(
      CUSTOMER_ORDER_ACCESS_STORAGE_KEY,
      JSON.stringify(tokens),
    );
  } catch {
    // Order confirmation remains usable when browser storage is unavailable.
  }
}

export function getCustomerOrderAccess(rawPhone: string): string | null {
  if (typeof window === "undefined") return null;
  const phone = normalizeCustomerPhone(rawPhone);
  if (!phone) return null;

  const token = readStoredTokens()[phone];
  if (token) return token;

  try {
    const legacyPhone = normalizeCustomerPhone(
      window.localStorage.getItem(LEGACY_FOOD_PHONE_KEY) ?? "",
    );
    if (legacyPhone === phone) {
      return window.localStorage.getItem(LEGACY_FOOD_TOKEN_KEY);
    }
  } catch {
    return null;
  }

  return null;
}
