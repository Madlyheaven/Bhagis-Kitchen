"use client";

import { useEffect, useState } from "react";
import { ANALYTICS_CONSENT_KEY } from "@/lib/analytics-consent";

export function AnalyticsPreferences() {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        setChoice(window.localStorage.getItem(ANALYTICS_CONSENT_KEY));
      } catch {
        setChoice(null);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function update(value: "accepted" | "declined") {
    try {
      window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
    } catch {
      // The choice takes effect for this page after reload.
    }
    window.location.reload();
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span>Analytics: {choice === "accepted" ? "allowed" : "off"}</span>
      <button type="button" onClick={() => update("declined")} className="underline underline-offset-2">
        Turn off
      </button>
      <button type="button" onClick={() => update("accepted")} className="underline underline-offset-2">
        Allow
      </button>
    </div>
  );
}
