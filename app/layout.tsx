import type { ReactNode } from "react";
import "./globals.css";
import { SiteShell } from "../components/layout/SiteShell";
import NextTopLoader from "nextjs-toploader";
import { AuthProvider } from "@/lib/auth-context";

export const metadata = {
  title: "Bhagi's Kitchen",
  description: "Delicious homemade food delivered to your door.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <NextTopLoader color="#40916C" showSpinner={false} shadow="0 0 10px #40916C,0 0 5px #40916C" zIndex={1600} />
        <AuthProvider>
          <SiteShell>{children}</SiteShell>
        </AuthProvider>
      </body>
    </html>
  );
}



