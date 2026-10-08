"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const navigation = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/food-orders", label: "Food Orders" },
  { href: "/admin/orders", label: "Shelf Orders" },
  { href: "/admin/stories", label: "Stories" },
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
    <div className="flex min-h-screen flex-col bg-[#0F172A] font-sans text-slate-100">
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#0B1120]/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 w-full max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Image
              src="/icon.png"
              alt="Bhagi's Kitchen"
              width={30}
              height={30}
              className="rounded-lg"
            />
            <div>
              <p className="text-sm font-bold leading-none text-white">
                Bhagi&apos;s Kitchen
              </p>
              <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-emerald-400">
                Admin
              </p>
            </div>
          </Link>

          <nav className="order-3 flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto">
            {navigation.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-emerald-500 text-slate-950"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={signOut}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-400 hover:text-rose-300"
          >
            Sign out
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
