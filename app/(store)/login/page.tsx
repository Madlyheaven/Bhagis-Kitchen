"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Mail, ArrowRight, CheckCircle, AlertCircle,
  Loader2, User, ChevronLeft,
} from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_token: "This login link is invalid. Please request a new one.",
  expired_token: "This login link has expired. Please request a new one.",
  user_not_found: "We couldn't find your account. Please try again.",
  server_error: "Something went wrong. Please try again.",
  db_unavailable: "Service temporarily unavailable. Please try again shortly.",
};

type Step = "email" | "signin" | "signup" | "sent";

export default function LoginPage() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [returningName, setReturningName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError ? (ERROR_MESSAGES[urlError] ?? "An error occurred. Please try again.") : null
  );

  // ── Step 1: check if email exists ─────────────────────────────────────────
  const handleEmailContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch(
        `/api/auth/check-email?email=${encodeURIComponent(trimmed)}`,
        { credentials: "include" }
      );
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Something went wrong.");
        setLoading(false);
        return;
      }

      if (data.exists) {
        setReturningName(data.firstName ?? null);
        setStep("signin");
      } else {
        setStep("signup");
      }
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: send magic link ────────────────────────────────────────────────
  const handleSendLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const body: Record<string, string> = { email: email.trim().toLowerCase() };
      if (step === "signup") {
        body.firstName = firstName.trim();
        body.lastName = lastName.trim();
      }

      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Something went wrong.");
      } else {
        setStep("sent");
      }
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setStep("email");
    setErrorMsg(null);
    setFirstName("");
    setLastName("");
    setReturningName(null);
  };

  // ── Header copy per step ───────────────────────────────────────────────────
  const headerContent = {
    email: {
      emoji: "🍽️",
      title: "Sign in or create an account",
      sub: "Enter your email to get started — no password needed.",
    },
    signin: {
      emoji: "👋",
      title: returningName ? `Welcome back, ${returningName}!` : "Welcome back!",
      sub: "We'll send a magic link to your inbox.",
    },
    signup: {
      emoji: "🎉",
      title: "Create your account",
      sub: "Just a couple of details and you're all set.",
    },
    sent: {
      emoji: "✉️",
      title: "Check your inbox!",
      sub: "",
    },
  }[step];

  return (
    <main className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#FFFDF7] px-4 py-12">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white shadow-[0_20px_60px_rgba(27,67,50,0.12)]">

          {/* Header */}
          <div className="bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] px-8 py-8 text-white">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">
              {headerContent.emoji}
            </div>
            <h1 className="font-serif text-2xl font-semibold leading-snug">
              {headerContent.title}
            </h1>
            {headerContent.sub && (
              <p className="mt-1 text-sm text-white/75">{headerContent.sub}</p>
            )}
          </div>

          {/* Body */}
          <div className="px-8 py-8">
            {errorMsg && (
              <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* ── SENT ── */}
            {step === "sent" && (
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#D8F3DC]">
                  <CheckCircle className="h-8 w-8 text-[#1B4332]" />
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#1A2614]">Check your inbox!</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5A7059]">
                  We&apos;ve sent a magic link to{" "}
                  <strong className="text-[#1B4332]">{email}</strong>.
                  Click it to continue — the link expires in 15 minutes.
                </p>
                <p className="mt-4 text-xs text-[#7A9580]">
                  Didn&apos;t receive it? Check your spam folder or{" "}
                  <button
                    type="button"
                    onClick={() => { setStep("email"); setErrorMsg(null); }}
                    className="font-semibold text-[#1B4332] underline underline-offset-2"
                  >
                    try again
                  </button>
                  .
                </p>
              </div>
            )}

            {/* ── STEP 1: Email ── */}
            {step === "email" && (
              <form onSubmit={handleEmailContinue} className="space-y-5">
                <div>
                  <label htmlFor="email" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#5A7059]">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A9580]" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      autoFocus
                      className="w-full rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] py-3 pl-10 pr-4 text-sm text-[#1A2614] outline-none transition placeholder:text-[#7A9580] focus:border-[#40916C] focus:ring-2 focus:ring-[#40916C]/20"
                    />
                  </div>
                </div>

                <button
                  id="email-continue-btn"
                  type="submit"
                  disabled={loading || !email.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3.5 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Checking…</>
                  ) : (
                    <>Continue <ArrowRight className="h-4 w-4" /></>
                  )}
                </button>

                <p className="mt-2 text-center text-xs leading-relaxed text-[#7A9580]">
                  We&apos;ll email you a magic link — no passwords, no fuss.
                  <br />
                  <Link href="/products" className="font-semibold text-[#2D6A4F] underline underline-offset-2">
                    Continue shopping without an account →
                  </Link>
                </p>
              </form>
            )}

            {/* ── STEP 2a: Sign In (returning user) ── */}
            {step === "signin" && (
              <form onSubmit={handleSendLink} className="space-y-5">
                {/* Email read-only pill */}
                <div className="flex items-center gap-2 rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#7A9580]" />
                  <span className="flex-1 truncate text-sm text-[#1A2614]">{email}</span>
                  <button
                    type="button"
                    onClick={handleBack}
                    className="text-xs font-semibold text-[#2D6A4F] underline underline-offset-2"
                  >
                    Change
                  </button>
                </div>

                <button
                  id="signin-submit-btn"
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3.5 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Sending link…</>
                  ) : (
                    <>Send Login Link <ArrowRight className="h-4 w-4" /></>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBack}
                  className="flex w-full items-center justify-center gap-1 text-xs text-[#7A9580] transition hover:text-[#1B4332]"
                >
                  <ChevronLeft className="h-3 w-3" /> Back
                </button>
              </form>
            )}

            {/* ── STEP 2b: Sign Up (new user) ── */}
            {step === "signup" && (
              <form onSubmit={handleSendLink} className="space-y-4">
                {/* Email read-only pill */}
                <div className="flex items-center gap-2 rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] px-4 py-3">
                  <Mail className="h-4 w-4 shrink-0 text-[#7A9580]" />
                  <span className="flex-1 truncate text-sm text-[#1A2614]">{email}</span>
                  <button
                    type="button"
                    onClick={handleBack}
                    className="text-xs font-semibold text-[#2D6A4F] underline underline-offset-2"
                  >
                    Change
                  </button>
                </div>

                {/* Name fields */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="firstName" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#5A7059]">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A9580]" />
                      <input
                        id="firstName"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Bhagi"
                        required
                        autoFocus
                        className="w-full rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] py-3 pl-10 pr-3 text-sm text-[#1A2614] outline-none transition placeholder:text-[#7A9580] focus:border-[#40916C] focus:ring-2 focus:ring-[#40916C]/20"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="lastName" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-[#5A7059]">
                      Last Name
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Optional"
                      className="w-full rounded-xl border border-[#D4E8DA] bg-[#F9F5ED] py-3 px-3 text-sm text-[#1A2614] outline-none transition placeholder:text-[#7A9580] focus:border-[#40916C] focus:ring-2 focus:ring-[#40916C]/20"
                    />
                  </div>
                </div>

                <p className="rounded-xl bg-[#F0FAF2] px-4 py-3 text-xs leading-relaxed text-[#5A7059]">
                  🔒 We&apos;ll email you a one-time magic link to verify your address and activate your account. No password required.
                </p>

                <button
                  id="signup-submit-btn"
                  type="submit"
                  disabled={loading || !firstName.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3.5 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Creating account…</>
                  ) : (
                    <>Create Account &amp; Send Link <ArrowRight className="h-4 w-4" /></>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBack}
                  className="flex w-full items-center justify-center gap-1 text-xs text-[#7A9580] transition hover:text-[#1B4332]"
                >
                  <ChevronLeft className="h-3 w-3" /> Back
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-[#7A9580]">
          By continuing, you agree to our{" "}
          <Link href="/terms-of-service" className="underline underline-offset-2">Terms of Service</Link>
          {" "}and{" "}
          <Link href="/privacy-policy" className="underline underline-offset-2">Privacy Policy</Link>.
        </p>
      </div>
    </main>
  );
}
