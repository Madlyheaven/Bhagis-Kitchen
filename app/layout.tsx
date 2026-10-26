import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteShell } from "../components/layout/SiteShell";
import NextTopLoader from "nextjs-toploader";
import { GoogleAnalyticsConsent } from "@/components/analytics/GoogleAnalyticsConsent";
import { SITE_URL } from "@/lib/seo";

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const bingVerification = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;
const analyticsId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Bhagi's Kitchen",
  description:
    "Fresh Andhra pulavs, curries and starters for local delivery in Hyderabad, plus handcrafted sweets, snacks and more from Bhagi's Kitchen.",
  verification: {
    ...(googleVerification ? { google: googleVerification } : {}),
    ...(bingVerification ? { other: { "msvalidate.01": bingVerification } } : {}),
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <NextTopLoader color="#40916C" showSpinner={false} shadow="0 0 10px #40916C,0 0 5px #40916C" zIndex={1600} />
        <SiteShell>{children}</SiteShell>
        {analyticsId && /^G-[A-Z0-9]+$/.test(analyticsId) ? (
          <GoogleAnalyticsConsent measurementId={analyticsId} />
        ) : null}
      </body>
    </html>
  );
}




