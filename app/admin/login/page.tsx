"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  MessageSquareQuote,
  PackageOpen,
  ShieldCheck,
  Sparkles,
  UserRound,
  UtensilsCrossed,
} from "lucide-react";

const workspaceTools = [
  {
    label: "Food orders",
    detail: "Kitchen queue and slots",
    icon: UtensilsCrossed,
    iconStyle: "border-rose-300/20 bg-rose-400/10 text-rose-300",
    dotStyle: "bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,.8)]",
  },
  {
    label: "Shelf orders",
    detail: "Packing and fulfilment",
    icon: PackageOpen,
    iconStyle: "border-emerald-300/20 bg-emerald-400/10 text-emerald-300",
    dotStyle: "bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,.8)]",
  },
  {
    label: "Reviews & stories",
    detail: "Moderate and publish",
    icon: MessageSquareQuote,
    iconStyle: "border-violet-300/20 bg-violet-400/10 text-violet-300",
    dotStyle: "bg-violet-400 shadow-[0_0_12px_rgba(196,181,253,.8)]",
  },
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    <main className="relative min-h-screen overflow-hidden bg-[#060B14] text-white selection:bg-amber-300 selection:text-slate-950">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.022)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.022)_1px,transparent_1px)] bg-[size:52px_52px] [mask-image:linear-gradient(to_bottom,black,transparent_90%)]" />
        <div className="absolute -left-40 -top-52 h-[34rem] w-[34rem] rounded-full bg-amber-400/[0.09] blur-[100px]" />
        <div className="absolute -bottom-44 right-[10%] h-[32rem] w-[32rem] rounded-full bg-emerald-400/[0.09] blur-[110px]" />
        <div className="absolute right-[-8rem] top-[12%] h-[26rem] w-[26rem] rounded-full bg-rose-500/[0.08] blur-[100px]" />
      </div>

      <div className="relative mx-auto grid min-h-screen w-full max-w-[1600px] lg:grid-cols-[minmax(0,1.08fr)_minmax(480px,.92fr)]">
        <section className="relative hidden min-h-screen overflow-hidden border-r border-white/[0.07] px-10 py-10 lg:flex lg:flex-col xl:px-16 xl:py-12">
          <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-amber-300/35 to-transparent" />

          <Link
            href="/"
            className="group relative z-10 flex w-fit items-center gap-3"
          >
            <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-2xl border border-amber-300/20 bg-white/[0.06] shadow-[0_12px_35px_rgba(245,158,11,.12)]">
              <Image
                src="/icon.png"
                alt="Bhagi's Kitchen"
                width={38}
                height={38}
                className="rounded-xl transition duration-300 group-hover:scale-105"
                priority
              />
            </span>
            <span>
              <span className="block text-base font-black tracking-tight text-white">
                Bhagi&apos;s Kitchen
              </span>
              <span className="mt-1 block text-[9px] font-black uppercase tracking-[0.24em] text-amber-300">
                Operations workspace
              </span>
            </span>
          </Link>

          <div className="relative z-10 my-auto max-w-3xl py-12">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/15 bg-amber-300/[0.06] px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.22em] text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              The kitchen behind the kitchen
            </div>

            <h1 className="mt-7 max-w-2xl text-5xl font-black leading-[1.02] tracking-[-0.055em] text-white xl:text-7xl">
              Every order.
              <span className="block bg-gradient-to-r from-amber-200 via-amber-400 to-rose-300 bg-clip-text text-transparent">
                One clear view.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-slate-400 xl:text-lg">
              A focused command centre for fresh-food preparation, shelf fulfilment and the feedback customers share with us.
            </p>

            <div className="mt-10 grid max-w-2xl gap-3 xl:grid-cols-3">
              {workspaceTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <div
                    key={tool.label}
                    className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.035] p-4 backdrop-blur transition duration-300 hover:-translate-y-1 hover:border-white/15 hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center justify-between">
                      <span className={`grid h-10 w-10 place-items-center rounded-xl border ${tool.iconStyle}`}>
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span className={`h-1.5 w-1.5 rounded-full ${tool.dotStyle}`} />
                    </div>
                    <p className="mt-5 text-sm font-black text-white">{tool.label}</p>
                    <p className="mt-1 text-[11px] leading-5 text-slate-500">{tool.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3 text-[11px] font-semibold text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Restricted access · Encrypted admin session
          </div>

          <div className="pointer-events-none absolute bottom-[-13rem] right-[-11rem] h-[34rem] w-[34rem] rounded-full border border-white/[0.04]">
            <div className="absolute inset-14 rounded-full border border-amber-300/[0.08]" />
            <div className="absolute inset-28 rounded-full border border-emerald-300/[0.08]" />
          </div>
        </section>

        <section className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 lg:px-12">
          <div className="w-full max-w-[520px]">
            <Link
              href="/"
              className="mb-7 inline-flex items-center gap-2 text-xs font-bold text-slate-500 transition hover:text-white lg:hidden"
            >
              <ArrowLeft className="h-4 w-4" /> Back to store
            </Link>

            <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.1] bg-[linear-gradient(145deg,rgba(20,30,49,.94),rgba(10,16,29,.9))] p-6 shadow-[0_40px_120px_rgba(0,0,0,.55)] backdrop-blur-2xl sm:p-9">
              <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300 to-transparent" />
              <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-amber-300/[0.07] blur-3xl" />

              <div className="relative">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3 lg:hidden">
                    <span className="grid h-12 w-12 place-items-center overflow-hidden rounded-2xl border border-amber-300/20 bg-white/[0.06]">
                      <Image
                        src="/icon.png"
                        alt="Bhagi's Kitchen"
                        width={38}
                        height={38}
                        className="rounded-xl"
                        priority
                      />
                    </span>
                    <div>
                      <p className="font-black text-white">Bhagi&apos;s Kitchen</p>
                      <p className="mt-1 text-[9px] font-black uppercase tracking-[0.2em] text-amber-300">Admin workspace</p>
                    </div>
                  </div>
                  <span className="ml-auto inline-flex items-center gap-2 rounded-full border border-emerald-300/15 bg-emerald-400/[0.07] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
                    Secure
                  </span>
                </div>

                <div className="mt-8">
                  <p className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.22em] text-amber-300">
                    <LockKeyhole className="h-3.5 w-3.5" /> Authorised team only
                  </p>
                  <h2 className="mt-3 text-3xl font-black tracking-[-0.04em] text-white sm:text-4xl">
                    Welcome back.
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    Sign in to open today&apos;s operations workspace.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                  <label className="block">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Admin ID
                    </span>
                    <span className="mt-2.5 flex min-h-14 items-center rounded-2xl border border-white/[0.09] bg-[#070D19]/80 px-4 transition focus-within:border-amber-300/60 focus-within:bg-[#080F1D] focus-within:ring-4 focus-within:ring-amber-300/[0.07]">
                      <UserRound className="h-4.5 w-4.5 shrink-0 text-slate-500" />
                      <input
                        type="text"
                        value={adminId}
                        onChange={(event) => setAdminId(event.target.value)}
                        autoComplete="username"
                        autoFocus
                        required
                        maxLength={128}
                        placeholder="Enter your admin ID"
                        className="min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold text-white outline-none placeholder:font-normal placeholder:text-slate-600"
                      />
                    </span>
                  </label>

                  <label className="block">
                    <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                      Password
                    </span>
                    <span className="mt-2.5 flex min-h-14 items-center rounded-2xl border border-white/[0.09] bg-[#070D19]/80 px-4 transition focus-within:border-amber-300/60 focus-within:bg-[#080F1D] focus-within:ring-4 focus-within:ring-amber-300/[0.07]">
                      <KeyRound className="h-4.5 w-4.5 shrink-0 text-slate-500" />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={adminPass}
                        onChange={(event) => setAdminPass(event.target.value)}
                        autoComplete="current-password"
                        required
                        maxLength={256}
                        placeholder="Enter your password"
                        className="min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold text-white outline-none placeholder:font-normal placeholder:text-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-white/[0.06] hover:text-slate-200"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </span>
                  </label>

                  {error ? (
                    <div
                      role="alert"
                      className="flex items-start gap-3 rounded-2xl border border-rose-400/20 bg-rose-400/[0.08] px-4 py-3.5 text-sm font-semibold text-rose-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                      <span>{error}</span>
                    </div>
                  ) : null}

                  <button
                    type="submit"
                    disabled={loading || !adminId.trim() || !adminPass}
                    className="group relative flex min-h-14 w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-r from-amber-300 via-amber-400 to-orange-400 px-5 text-sm font-black text-[#121827] shadow-[0_16px_40px_rgba(245,158,11,.2)] transition duration-300 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_20px_50px_rgba(245,158,11,.28)] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <span className="absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-22deg] bg-white/35 blur-sm transition duration-700 group-hover:left-[120%]" />
                    <span className="relative flex items-center gap-2.5">
                      {loading ? (
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950/25 border-t-slate-950" />
                      ) : (
                        <ShieldCheck className="h-4.5 w-4.5" />
                      )}
                      {loading ? "Opening workspace..." : "Enter Command Centre"}
                      {!loading ? <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /> : null}
                    </span>
                  </button>
                </form>

                <div className="mt-6 flex items-center justify-center gap-2 border-t border-white/[0.07] pt-5 text-center text-[10px] font-semibold leading-5 text-slate-600">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Credentials are verified through a protected server session.
                </div>
              </div>
            </div>

            <p className="mt-6 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-slate-700">
              Bhagi&apos;s Kitchen · Private operations portal
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
