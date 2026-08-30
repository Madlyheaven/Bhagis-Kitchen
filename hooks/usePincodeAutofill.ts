"use client";

import { useCallback, useRef, useState } from "react";

export interface PincodeData {
  pincode: string;
  city: string;
  state: string;
  serviceable: boolean;
  cod_available: boolean;
  source: "cache" | "delhivery" | "indiapost";
}

export function usePincodeAutofill() {
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLookedUp = useRef<string>("");

  const lookup = useCallback(
    (pincode: string, onResult: (data: PincodeData) => void) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setWarning(null);

      if (!/^\d{6}$/.test(pincode)) return;
      // Don't re-fetch if same pincode already resolved
      if (pincode === lastLookedUp.current) return;

      debounceRef.current = setTimeout(async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/pincode/${pincode}`);
          if (!res.ok) {
            // 404 = pincode not found — silent, let user type manually
            return;
          }
          const data: PincodeData = await res.json();
          lastLookedUp.current = pincode;
          onResult(data);

          // Soft warning for ODA/non-serviceable — never hard-blocks checkout
          if (!data.serviceable) {
            setWarning(
              "Heads up: Delhivery may not deliver to this pincode. " +
              "You can still place the order and we'll confirm delivery."
            );
          }
        } catch {
          // Network error — silent fail, user just types manually
        } finally {
          setLoading(false);
        }
      }, 300);
    },
    []
  );

  const reset = useCallback(() => {
    lastLookedUp.current = "";
    setWarning(null);
  }, []);

  return { lookup, loading, warning, reset };
}
