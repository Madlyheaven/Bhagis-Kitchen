"use client";

import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  LogOut,
  MessageSquareQuote,
  PackageOpen,
  Ticket,
  UtensilsCrossed,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const navigation = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/food-orders", label: "Food Orders", icon: UtensilsCrossed },
  { href: "/admin/orders", label: "Shelf Orders", icon: PackageOpen },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/admin/stories", label: "Reviews", icon: MessageSquareQuote },
];

type AuthState = "checking" | "authenticated" | "failed";

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === "/admin/login";
  const [authState, setAuthState] = useState<AuthState>("checking");

  useEffect(() => {
    if (isLoginPage) return;

    let active = true;
    fetch("/api/admin/auth", { cache: "no-store" })
      .then((response) => {
        if (!active) return;
        if (response.ok) {
          setAuthState("authenticated");
          return;
        }
        if (response.status === 401) {
          const next = encodeURIComponent(pathname);
          router.replace(`/admin/login?next=${next}`);
          return;
        }
        setAuthState("failed");
      })
      .catch(() => {
        if (active) setAuthState("failed");
      });

    return () => {
      active = false;
    };
  }, [isLoginPage, pathname, router]);

  async function signOut() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.replace("/admin/login");
  }

  if (isLoginPage) return <>{children}</>;

  if (authState !== "authenticated") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A] px-6 text-center text-slate-300">
        {authState === "failed" ? (
          <div>
            <p className="font-semibold text-white">Unable to verify admin access.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950"
            >
              Try again
            </button>
          </div>
        ) : (
          <p className="text-sm font-semibold">Checking admin session…</p>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#070c18] font-sans text-slate-100">
      <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#080e1c]/88 shadow-[0_18px_50px_rgba(0,0,0,.28)] backdrop-blur-xl">
        <div className="mx-auto flex min-h-[74px] w-full max-w-[1800px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-7">
          <Link href="/admin" className="group flex items-center gap-3">
            <span className="relative grid h-11 w-11 place-items-center overflow-hidden rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-300/20 to-rose-500/10 shadow-[0_8px_25px_rgba(245,158,11,.12)]">
            <Image
              src="/icon.png"
              alt="Bhagi's Kitchen"
              width={34}
              height={34}
              className="rounded-xl transition duration-300 group-hover:scale-105"
            />
            </span>
            <div>
              <p className="text-sm font-black leading-none tracking-tight text-white">
                Bhagi&apos;s Kitchen
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.22em] text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                Command centre
              </p>
            </div>
          </Link>

          <nav className="order-3 flex w-full gap-1.5 overflow-x-auto rounded-2xl border border-white/[0.06] bg-white/[0.025] p-1.5 sm:order-none sm:w-auto">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition duration-200 ${
                    active
                      ? "bg-gradient-to-r from-amber-300 to-amber-400 text-slate-950 shadow-[0_8px_24px_rgba(251,191,36,.2)]"
                      : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <Icon size={14} strokeWidth={2.2} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.025] px-3.5 py-2.5 text-xs font-bold text-slate-400 transition hover:border-rose-400/60 hover:bg-rose-400/10 hover:text-rose-300"
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </header>

      <div className="relative flex flex-1 flex-col overflow-hidden bg-[radial-gradient(circle_at_78%_4%,rgba(16,185,129,.09),transparent_28%),radial-gradient(circle_at_18%_22%,rgba(245,158,11,.07),transparent_26%),linear-gradient(180deg,#0a1120_0%,#080d18_100%)] before:pointer-events-none before:absolute before:inset-0 before:bg-[linear-gradient(rgba(255,255,255,.018)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.018)_1px,transparent_1px)] before:bg-[size:48px_48px]">
        <div className="relative flex flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}
