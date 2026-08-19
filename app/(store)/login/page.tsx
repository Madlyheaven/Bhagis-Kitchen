"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, ArrowRight, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_token: "This login link is invalid. Please request a new one.",
  expired_token: "This login link has expired. Please request a new one.",
  user_not_found: "Account not found. Please try again.",
  server_error: "Something went wrong. Please try again.",
  db_unavailable: "Service temporarily unavailable. Please try again shortly.",
};

export default function LoginPage() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError ? (ERROR_MESSAGES[urlError] ?? "An error occurred. Please try again.") : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    setStatus("loading");
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Something went wrong.");
        setStatus("error");
      } else {
        setStatus("sent");
      }
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
      setStatus("error");
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#FFFDF7] px-4 py-12">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="overflow-hidden rounded-[28px] border border-[#D4E8DA] bg-white shadow-[0_20px_60px_rgba(27,67,50,0.12)]">
          {/* Header */}
          <div className="bg-gradient-to-br from-[#1B4332] via-[#2D6A4F] to-[#40916C] px-8 py-8 text-white">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-2xl">
              🍽️
            </div>
            <h1 className="font-serif text-2xl font-semibold">Welcome back</h1>
            <p className="mt-1 text-sm text-white/75">
              Sign in to Bhagi&apos;s Kitchen — no password needed.
            </p>
          </div>

          {/* Body */}
          <div className="px-8 py-8">
            {status === "sent" ? (
              /* ── Success state ── */
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#D8F3DC]">
                  <CheckCircle className="h-8 w-8 text-[#1B4332]" />
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#1A2614]">Check your inbox!</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#5A7059]">
                  We&apos;ve sent a login link to <strong className="text-[#1B4332]">{email}</strong>.
                  Click it to sign in — the link expires in 15 minutes.
                </p>
                <p className="mt-4 text-xs text-[#7A9580]">
                  Didn&apos;t receive it? Check your spam folder or{" "}
                  <button
                    type="button"
                    onClick={() => { setStatus("idle"); setErrorMsg(null); }}
                    className="font-semibold text-[#1B4332] underline underline-offset-2"
                  >
                    try again
                  </button>
                  .
                </p>
              </div>
            ) : (
              /* ── Form ── */
              <>
                {errorMsg && (
                  <div className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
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
                    id="login-submit-btn"
                    type="submit"
                    disabled={status === "loading" || !email.trim()}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3.5 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {status === "loading" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending link…
                      </>
                    ) : (
                      <>
                        Send Login Link
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-6 text-center text-xs leading-relaxed text-[#7A9580]">
                  We&apos;ll email you a magic link — no passwords, no fuss.
                  <br />
                  <Link href="/products" className="font-semibold text-[#2D6A4F] underline underline-offset-2">
                    Continue shopping without an account →
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] text-[#7A9580]">
          By signing in, you agree to our{" "}
          <Link href="/terms-of-service" className="underline underline-offset-2">Terms of Service</Link>
          {" "}and{" "}
          <Link href="/privacy-policy" className="underline underline-offset-2">Privacy Policy</Link>.
        </p>
      </div>
    </main>
  );
}
