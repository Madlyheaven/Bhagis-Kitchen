"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Script from "next/script";
import { ANALYTICS_CONSENT_KEY } from "@/lib/analytics-consent";

type Consent = "accepted" | "declined" | null;

export function GoogleAnalyticsConsent({ measurementId }: { measurementId: string }) {
  const [consent, setConsent] = useState<Consent>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(ANALYTICS_CONSENT_KEY);
        if (stored === "accepted" || stored === "declined") setConsent(stored);
      } catch {
        // A browser can disable storage; this session's choice still works.
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function choose(value: Exclude<Consent, null>) {
    try {
      window.localStorage.setItem(ANALYTICS_CONSENT_KEY, value);
    } catch {
      // Keep the choice for this page even when storage is unavailable.
    }
    setConsent(value);
  }

  if (!ready) return null;

  return (
    <>
      {consent === "accepted" ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${measurementId}');`}
          </Script>
        </>
      ) : null}
      {consent === null ? (
        <section
          role="dialog"
          aria-labelledby="analytics-consent-title"
          className="fixed inset-x-3 bottom-3 z-[1700] mx-auto max-w-lg rounded-xl border border-[#D4E8DA] bg-white p-4 text-[#1A2614] shadow-xl sm:bottom-5 sm:p-5"
        >
          <h2 id="analytics-consent-title" className="font-semibold">
            Help us improve Bhagi&apos;s Kitchen?
          </h2>
          <p className="mt-1 text-sm leading-5 text-[#35533B]">
            With your permission, Google Analytics can measure which pages people
            visit. You can change your choice in our{" "}
            <Link href="/privacy-policy" className="underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => choose("declined")}
              className="rounded-lg border border-[#D4E8DA] px-4 py-2 text-sm font-semibold"
            >
              No thanks
            </button>
            <button
              type="button"
              onClick={() => choose("accepted")}
              className="rounded-lg bg-[#2D6A4F] px-4 py-2 text-sm font-semibold text-white"
            >
              Allow analytics
            </button>
          </div>
        </section>
      ) : null}
    </>
  );
}
