"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, adminPass }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? "Invalid credentials.");
        return;
      }

      const requestedPath = new URLSearchParams(window.location.search).get(
        "next",
      );
      const destination =
        requestedPath?.startsWith("/admin") &&
        !requestedPath.startsWith("/admin/login")
          ? requestedPath
          : "/admin";
      router.replace(destination);
    } catch {
      setError("Unable to reach the admin service. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_20%_10%,rgba(245,158,11,.16),transparent_30%),radial-gradient(circle_at_85%_80%,rgba(16,185,129,.13),transparent_32%),#070c18] px-5 py-10">
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] bg-[size:44px_44px]" />
      <section className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/80 p-7 shadow-[0_40px_100px_rgba(0,0,0,.48)] backdrop-blur-xl sm:p-9">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300 to-transparent" />
        <div className="flex items-center gap-3">
          <Image
            src="/icon.png"
            alt="Bhagi's Kitchen"
            width={48}
            height={48}
            className="rounded-xl"
          />
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-300">
              Secure administration
            </p>
            <h1 className="mt-1 text-xl font-bold text-white">
              Bhagi&apos;s Kitchen
            </h1>
          </div>
        </div>

        <p className="mt-6 text-sm leading-6 text-slate-400">
          Sign in once to manage food orders, Shelf orders, customer stories,
          and other protected tools.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <label className="block">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-300">
              Admin ID
            </span>
            <input
              type="text"
              value={adminId}
              onChange={(event) => setAdminId(event.target.value)}
              autoComplete="username"
              required
              maxLength={128}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-300/70 focus:ring-2 focus:ring-amber-300/15"
            />
          </label>

          <label className="block">
            <span className="text-xs font-bold uppercase tracking-[0.12em] text-slate-300">
              Password
            </span>
            <input
              type="password"
              value={adminPass}
              onChange={(event) => setAdminPass(event.target.value)}
              autoComplete="current-password"
              required
              maxLength={256}
              className="mt-2 w-full rounded-xl border border-white/10 bg-slate-950/80 px-4 py-3 text-sm text-white outline-none transition focus:border-amber-300/70 focus:ring-2 focus:ring-amber-300/15"
            />
          </label>

          {error ? (
            <p role="alert" className="text-sm font-semibold text-rose-400">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-amber-300 to-amber-400 px-4 py-3 text-sm font-black text-slate-950 shadow-[0_12px_30px_rgba(245,158,11,.22)] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in to Admin"}
          </button>
        </form>
      </section>
    </main>
  );
}
