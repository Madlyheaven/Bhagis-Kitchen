"use client";

import { useState, useEffect, useCallback } from "react";
import { CheckCircle, XCircle, LogOut, RefreshCw, Clock, Star } from "lucide-react";

type Story = {
  id: number;
  name: string;
  location: string;
  text: string;
  rating: number;
  is_approved: boolean;
  created_at: number;
};

export default function AdminStoriesPage() {
  const [adminId, setAdminId] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== "undefined" ? sessionStorage.getItem("admin_token") : null
  );
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionState, setActionState] = useState<Record<number, "approving" | "rejecting" | "done">>({});

  // ── Fetch all stories (approved + pending) ──────────────────────────────────
  const fetchStories = useCallback(async (t: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/customer-stories?admin=1", {
        headers: { Authorization: `Bearer ${t}` },
      });
      const data = await res.json();
      if (data.stories) setStories(data.stories);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) fetchStories(token);
  }, [token, fetchStories]);

  // ── Login ───────────────────────────────────────────────────────────────────
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, adminPass }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) throw new Error(data.error ?? "Failed");
      sessionStorage.setItem("admin_token", data.token);
      setToken(data.token);
    } catch (err: any) {
      setLoginError(err.message ?? "Invalid credentials.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("admin_token");
    setToken(null);
    setStories([]);
  };

  // ── Approve / Reject ────────────────────────────────────────────────────────
  const handleAction = async (id: number, action: "approve" | "reject") => {
    if (!token) return;
    setActionState((s) => ({ ...s, [id]: action === "approve" ? "approving" : "rejecting" }));
    try {
      await fetch(`/api/customer-stories?id=${id}&action=${action}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      setActionState((s) => ({ ...s, [id]: "done" }));
      // Remove from list after 800ms
      setTimeout(() => {
        setStories((prev) => prev.filter((s) => s.id !== id));
        setActionState((s) => { const n = { ...s }; delete n[id]; return n; });
      }, 800);
    } catch {
      setActionState((s) => { const n = { ...s }; delete n[id]; return n; });
    }
  };

  const pending  = stories.filter((s) => !s.isApproved);
  const approved = stories.filter((s) => s.isApproved);

  // ── Login screen ────────────────────────────────────────────────────────────
  if (!token) {
    return (
      <main className="min-h-screen bg-[#0D1F17] flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-[#1A2E22] p-8 shadow-2xl">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#40916C]/20 text-3xl">
              🍳
            </div>
            <h1 className="text-2xl font-bold text-white">Admin Panel</h1>
            <p className="mt-1 text-sm text-white/40">Bhagi&apos;s Kitchen · Stories Review</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-[#74C69D]">Admin ID</label>
              <input
                required type="text" autoComplete="username"
                value={adminId} onChange={(e) => setAdminId(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#40916C] focus:outline-none"
                placeholder="Enter your admin ID"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-widest text-[#74C69D]">Password</label>
              <input
                required type="password" autoComplete="current-password"
                value={adminPass} onChange={(e) => setAdminPass(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-[#40916C] focus:outline-none"
                placeholder="••••••••"
              />
            </div>

            {loginError && (
              <p className="rounded-lg bg-red-900/30 px-4 py-2 text-xs text-red-400">{loginError}</p>
            )}

            <button
              type="submit" disabled={isLoggingIn}
              className="w-full rounded-xl bg-[#40916C] py-3 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:opacity-50"
            >
              {isLoggingIn ? "Signing in…" : "Sign In"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  // ── Admin dashboard ─────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-[#0D1F17] p-6 text-white">
      <div className="mx-auto max-w-4xl">

        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Customer Stories</h1>
            <p className="text-sm text-white/40">Review and approve submitted stories</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => fetchStories(token)}
              className="flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 transition hover:text-white">
              <RefreshCw className="h-4 w-4" /> Refresh
            </button>
            <button onClick={handleLogout}
              className="flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-400 transition hover:bg-red-900/20">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>

        {loading && (
          <div className="py-20 text-center text-white/40">Loading stories…</div>
        )}

        {/* ── Pending ── */}
        {!loading && pending.length > 0 && (
          <section className="mb-10">
            <div className="mb-4 flex items-center gap-2">
              <Clock className="h-4 w-4 text-yellow-400" />
              <h2 className="font-semibold text-yellow-400">Pending Review ({pending.length})</h2>
            </div>
            <div className="space-y-4">
              {pending.map((story) => {
                const state = actionState[story.id];
                return (
                  <div key={story.id}
                    className={`rounded-2xl border bg-[#1A2E22] p-5 transition-all ${
                      state === "done" ? "border-green-500/40 opacity-50" : "border-white/10"
                    }`}>
                    <div className="mb-3 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-white">{story.name}</p>
                        <p className="text-xs text-white/40">{story.location}</p>
                        <div className="mt-1 flex gap-0.5">
                          {story.rating && [1,2,3,4,5].map((s) => (
                            <Star key={s} className={`h-3.5 w-3.5 ${story.rating >= s ? "fill-yellow-400 text-yellow-400" : "text-white/20"}`} />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-white/30">
                        {new Date(story.created_at * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <p className="mb-4 text-sm leading-relaxed text-white/70">{story.text}</p>
                    <div className="flex gap-3">
                      <button
                        onClick={() => handleAction(story.id, "approve")}
                        disabled={!!state}
                        className="flex items-center gap-2 rounded-xl bg-[#40916C] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#2D6A4F] disabled:opacity-50"
                      >
                        <CheckCircle className="h-4 w-4" />
                        {state === "approving" ? "Approving…" : state === "done" ? "Approved ✓" : "Approve"}
                      </button>
                      <button
                        onClick={() => handleAction(story.id, "reject")}
                        disabled={!!state}
                        className="flex items-center gap-2 rounded-xl border border-red-500/30 px-5 py-2 text-sm font-bold text-red-400 transition hover:bg-red-900/20 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        {state === "rejecting" ? "Rejecting…" : "Reject"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {!loading && pending.length === 0 && (
          <div className="mb-10 rounded-2xl border border-white/10 bg-[#1A2E22] py-12 text-center">
            <p className="text-2xl">✅</p>
            <p className="mt-2 font-semibold text-white">All caught up!</p>
            <p className="text-sm text-white/40">No pending stories to review.</p>
          </div>
        )}

        {/* ── Approved ── */}
        {!loading && approved.length > 0 && (
          <section>
            <div className="mb-4 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-[#74C69D]" />
              <h2 className="font-semibold text-[#74C69D]">Live on Site ({approved.length})</h2>
            </div>
            <div className="space-y-3">
              {approved.map((story) => (
                <div key={story.id} className="flex items-start justify-between gap-4 rounded-2xl border border-white/5 bg-[#162519] p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">{story.name} · <span className="text-white/40">{story.location}</span></p>
                    <p className="mt-1 truncate text-xs text-white/50">{story.text}</p>
                  </div>
                  <button
                    onClick={() => handleAction(story.id, "reject")}
                    className="shrink-0 rounded-lg border border-red-500/20 px-3 py-1 text-xs text-red-400 transition hover:bg-red-900/20"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
