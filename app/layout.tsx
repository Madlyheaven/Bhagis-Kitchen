import type { ReactNode } from "react";
import "./globals.css";
import { SiteShell } from "../components/layout/SiteShell";

export const metadata = {
  title: "Bhagi's Kitchen",
  description: "Delicious homemade food delivered to your door.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}

