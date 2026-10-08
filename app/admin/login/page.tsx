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
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#1E3A34_0,transparent_38%),#0F172A] px-5 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-700 bg-slate-900/95 p-7 shadow-2xl sm:p-9">
        <div className="flex items-center gap-3">
          <Image
            src="/icon.png"
            alt="Bhagi's Kitchen"
            width={48}
            height={48}
            className="rounded-xl"
          />
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400">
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
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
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
              className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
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
            className="w-full rounded-xl bg-emerald-400 px-4 py-3 text-sm font-black text-slate-950 transition hover:bg-emerald-300 disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in to Admin"}
          </button>
        </form>
      </section>
    </main>
  );
}
