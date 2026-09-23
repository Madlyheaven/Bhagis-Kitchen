"use client";

import { useEffect, useState, useCallback } from "react";

// ─── Types ─────────────────────────────────────────────────────────────────────
type Zone = "shelf" | "food";
type FilterZone = "all" | Zone;

interface Story {
  id: number;
  name: string;
  location: string;
  text: string;
  rating: number;
  isApproved: boolean;
  createdAt: number; // Unix seconds
  zone: Zone | null;
}

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAGE_SIZE = 5;

// ─── Helpers ───────────────────────────────────────────────────────────────────
function formatDate(createdAt: number): string {
  if (!createdAt) return "—";
  const date = new Date(createdAt * 1000);
  if (isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div style={{ display: "flex", gap: "2px" }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= rating ? "#F59E0B" : "#334155", fontSize: "14px" }}>
          ★
        </span>
      ))}
    </div>
  );
}

function ZoneBadge({ zone }: { zone: Zone | null }) {
  if (!zone) return null;
  const isShelf = zone === "shelf";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        padding: "2px 10px",
        borderRadius: "9999px",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.04em",
        textTransform: "uppercase",
        background: isShelf ? "rgba(16,185,129,0.15)" : "rgba(244,63,94,0.15)",
        color: isShelf ? "#34D399" : "#FB7185",
        border: `1px solid ${isShelf ? "rgba(52,211,153,0.3)" : "rgba(251,113,133,0.3)"}`,
      }}
    >
      <span style={{ fontSize: "8px" }}>●</span>
      {isShelf ? "Shelf Collection" : "Ready to Eat"}
    </span>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────────
export default function AdminStoriesPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminId, setAdminId] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [allStories, setAllStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<"pending" | "approved">("pending");
  const [zoneFilter, setZoneFilter] = useState<FilterZone>("all");
  const [page, setPage] = useState(1);

  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // Restore token from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem("bhagi_admin_token");
    if (stored) setToken(stored);
  }, []);

  // ── Login ──
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, adminPass }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setLoginError(data.error ?? "Invalid credentials.");
      } else {
        sessionStorage.setItem("bhagi_admin_token", data.token);
        setToken(data.token);
      }
    } catch {
      setLoginError("Network error. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }

  // ── Fetch stories ──
  const fetchStories = useCallback(async (tok: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/customer-stories?admin=1", {
        headers: { Authorization: `Bearer ${tok}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Failed to fetch.");
      setAllStories(data.stories ?? []);
    } catch (err: any) {
      setError(err.message ?? "Failed to load stories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) fetchStories(token);
  }, [token, fetchStories]);

  // ── Toast ──
  function showToast(msg: string, type: "success" | "error") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  // ── Approve / Reject ──
  async function handleAction(id: number, action: "approve" | "reject") {
    if (!token) return;
    setActionLoading(id);
    try {
      const res = await fetch(`/api/customer-stories?id=${id}&action=${action}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Action failed.");
      setAllStories((prev) =>
        action === "reject"
          ? prev.filter((s) => s.id !== id)
          : prev.map((s) => (s.id === id ? { ...s, isApproved: true } : s))
      );
      showToast(
        action === "approve" ? "Story approved ✓" : "Story rejected and deleted.",
        "success"
      );
    } catch (err: any) {
      showToast(err.message ?? "Something went wrong.", "error");
    } finally {
      setActionLoading(null);
    }
  }

  // ── Logout ──
  function handleLogout() {
    sessionStorage.removeItem("bhagi_admin_token");
    setToken(null);
    setAllStories([]);
  }

  // ── Derived data ──
  const pending = allStories.filter((s) => !s.isApproved);
  const approved = allStories.filter((s) => s.isApproved);
  const displayList = activeTab === "pending" ? pending : approved;
  const filtered =
    zoneFilter === "all" ? displayList : displayList.filter((s) => s.zone === zoneFilter);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Reset page on tab/zone change
  useEffect(() => setPage(1), [activeTab, zoneFilter]);

  // ──────────────────────────────────────────────────────────────────────────────
  // LOGIN SCREEN
  // ──────────────────────────────────────────────────────────────────────────────
  if (!token) {
    return (
      <div style={styles.loginRoot}>
        <div style={styles.loginCard}>
          <div style={styles.loginLogo}>
            <span style={{ fontSize: "32px" }}>🍱</span>
          </div>
          <h1 style={styles.loginTitle}>Bhagi&apos;s Kitchen</h1>
          <p style={styles.loginSubtitle}>Admin Portal</p>

          <form onSubmit={handleLogin} style={{ width: "100%" }}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Admin ID</label>
              <input
                style={styles.input}
                type="text"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="Enter admin ID"
                autoComplete="username"
                required
              />
            </div>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Password</label>
              <input
                style={styles.input}
                type="password"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
            {loginError && <p style={styles.errorText}>{loginError}</p>}
            <button style={styles.loginBtn} type="submit" disabled={loginLoading}>
              {loginLoading ? "Signing in…" : "Sign In →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────────────────────────────────────────
  // DASHBOARD
  // ──────────────────────────────────────────────────────────────────────────────
  return (
    <div style={styles.dashRoot}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            ...styles.toast,
            background: toast.type === "success" ? "#064e3b" : "#4c0519",
            borderColor: toast.type === "success" ? "#34D399" : "#FB7185",
            color: toast.type === "success" ? "#34D399" : "#FB7185",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* ── Sidebar ── */}
      <aside style={styles.sidebar}>
        <div style={styles.sidebarBrand}>
          <span style={{ fontSize: "26px" }}>🍱</span>
          <div>
            <div style={styles.brandName}>Bhagi&apos;s Kitchen</div>
            <div style={styles.brandSub}>Admin Console</div>
          </div>
        </div>

        <nav style={styles.sidebarNav}>
          <button
            style={{ ...styles.navItem, ...(activeTab === "pending" ? styles.navItemActive : {}) }}
            onClick={() => setActiveTab("pending")}
          >
            <span style={styles.navIcon}>⏳</span>
            <span style={{ flex: 1 }}>Pending</span>
            {pending.length > 0 && (
              <span style={styles.navBadge}>{pending.length}</span>
            )}
          </button>
          <button
            style={{ ...styles.navItem, ...(activeTab === "approved" ? styles.navItemActive : {}) }}
            onClick={() => setActiveTab("approved")}
          >
            <span style={styles.navIcon}>✅</span>
            <span style={{ flex: 1 }}>Approved</span>
            <span
              style={{
                ...styles.navBadge,
                background: "rgba(52,211,153,0.15)",
                color: "#34D399",
              }}
            >
              {approved.length}
            </span>
          </button>
        </nav>

        <div style={styles.sidebarFooter}>
          <div style={styles.totalPill}>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>Total Stories</span>
            <span style={{ color: "#F1F5F9", fontWeight: 700, fontSize: "20px" }}>
              {allStories.length}
            </span>
          </div>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={styles.main}>
        {/* Header */}
        <div style={styles.pageHeader}>
          <div>
            <h1 style={styles.pageTitle}>
              {activeTab === "pending" ? "Pending Reviews" : "Approved Stories"}
            </h1>
            <p style={styles.pageDesc}>
              {activeTab === "pending"
                ? "Approve or reject customer-submitted stories"
                : "All published customer testimonials"}
            </p>
          </div>
          <button
            style={styles.refreshBtn}
            onClick={() => token && fetchStories(token)}
            title="Refresh"
          >
            ↺ Refresh
          </button>
        </div>

        {/* Zone Filter Tabs */}
        <div style={styles.zoneTabs}>
          {(["all", "shelf", "food"] as FilterZone[]).map((z) => (
            <button
              key={z}
              style={{ ...styles.zoneTab, ...(zoneFilter === z ? styles.zoneTabActive : {}) }}
              onClick={() => setZoneFilter(z)}
            >
              {z === "all" && "All"}
              {z === "shelf" && "🏪 Shelf Collection"}
              {z === "food" && "🍜 Ready to Eat"}
              <span style={styles.zoneCount}>
                {z === "all"
                  ? displayList.length
                  : displayList.filter((s) => s.zone === z).length}
              </span>
            </button>
          ))}
        </div>

        {/* Body */}
        {loading ? (
          <div style={styles.stateBox}>
            <div style={styles.spinner} />
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>Loading stories…</p>
          </div>
        ) : error ? (
          <div style={styles.stateBox}>
            <p style={{ color: "#FB7185" }}>⚠ {error}</p>
            <button style={styles.retryBtn} onClick={() => token && fetchStories(token)}>
              Retry
            </button>
          </div>
        ) : paginated.length === 0 ? (
          <div style={styles.stateBox}>
            <span style={{ fontSize: "48px" }}>🎉</span>
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>
              {activeTab === "pending" ? "No pending stories." : "No approved stories yet."}
            </p>
          </div>
        ) : (
          <>
            <div style={styles.cardList}>
              {paginated.map((story) => (
                <StoryCard
                  key={story.id}
                  story={story}
                  isPending={activeTab === "pending"}
                  actionLoading={actionLoading}
                  onAction={handleAction}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div style={styles.pagination}>
                <button
                  style={{ ...styles.pageBtn, opacity: safePage <= 1 ? 0.4 : 1 }}
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span style={styles.pageInfo}>
                  Page {safePage} of {totalPages}
                </span>
                <button
                  style={{ ...styles.pageBtn, opacity: safePage >= totalPages ? 0.4 : 1 }}
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

// ─── Story Card Component ───────────────────────────────────────────────────────
function StoryCard({
  story,
  isPending,
  actionLoading,
  onAction,
}: {
  story: Story;
  isPending: boolean;
  actionLoading: number | null;
  onAction: (id: number, action: "approve" | "reject") => void;
}) {
  const busy = actionLoading === story.id;
  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <span style={styles.cardName}>{story.name}</span>
            <ZoneBadge zone={story.zone} />
          </div>
          <span style={styles.cardLocation}>📍 {story.location}</span>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <StarRating rating={story.rating} />
          <span style={styles.cardDate}>{formatDate(story.createdAt)}</span>
        </div>
      </div>

      <p style={styles.cardText}>&quot;{story.text}&quot;</p>

      {isPending && (
        <div style={styles.cardActions}>
          <button
            style={{ ...styles.approveBtn, opacity: busy ? 0.6 : 1 }}
            disabled={busy}
            onClick={() => onAction(story.id, "approve")}
          >
            {busy ? "…" : "✓ Approve"}
          </button>
          <button
            style={{ ...styles.rejectBtn, opacity: busy ? 0.6 : 1 }}
            disabled={busy}
            onClick={() => onAction(story.id, "reject")}
          >
            {busy ? "…" : "✕ Reject"}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────────
const styles: Record<string, React.CSSProperties> = {
  // Login
  loginRoot: {
    minHeight: "100vh",
    background: "#0F172A",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "Inter, system-ui, sans-serif",
    padding: "24px",
  },
  loginCard: {
    background: "#1E293B",
    border: "1px solid #334155",
    borderRadius: "16px",
    padding: "40px 36px",
    width: "100%",
    maxWidth: "400px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "8px",
    boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
  },
  loginLogo: {
    width: "64px",
    height: "64px",
    borderRadius: "16px",
    background: "rgba(245,158,11,0.15)",
    border: "1px solid rgba(245,158,11,0.3)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: "8px",
  },
  loginTitle: {
    color: "#F1F5F9",
    fontSize: "22px",
    fontWeight: 700,
    margin: 0,
    letterSpacing: "-0.3px",
  },
  loginSubtitle: {
    color: "#64748B",
    fontSize: "12px",
    margin: "0 0 24px",
    letterSpacing: "0.05em",
    textTransform: "uppercase",
  },
  fieldGroup: { width: "100%", marginBottom: "16px" },
  label: {
    display: "block",
    color: "#94A3B8",
    fontSize: "11px",
    fontWeight: 600,
    marginBottom: "6px",
    letterSpacing: "0.05em",
    textTransform: "uppercase",
  },
  input: {
    width: "100%",
    padding: "10px 14px",
    background: "#0F172A",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#F1F5F9",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
  },
  errorText: {
    color: "#FB7185",
    fontSize: "13px",
    margin: "0 0 12px",
    textAlign: "center",
  },
  loginBtn: {
    width: "100%",
    padding: "12px",
    background: "linear-gradient(135deg, #F59E0B, #D97706)",
    border: "none",
    borderRadius: "8px",
    color: "#0F172A",
    fontWeight: 700,
    fontSize: "14px",
    cursor: "pointer",
    marginTop: "4px",
    letterSpacing: "0.02em",
  },

  // Dashboard
  dashRoot: {
    display: "flex",
    minHeight: "100vh",
    background: "#0F172A",
    fontFamily: "Inter, system-ui, sans-serif",
    color: "#F1F5F9",
  },
  sidebar: {
    width: "260px",
    flexShrink: 0,
    background: "#0B1120",
    borderRight: "1px solid #1E293B",
    display: "flex",
    flexDirection: "column",
    position: "sticky",
    top: 0,
    height: "100vh",
    overflowY: "auto",
  },
  sidebarBrand: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "28px 20px 20px",
    borderBottom: "1px solid #1E293B",
  },
  brandName: {
    color: "#F1F5F9",
    fontWeight: 700,
    fontSize: "14px",
    lineHeight: 1.2,
  },
  brandSub: {
    color: "#64748B",
    fontSize: "10px",
    letterSpacing: "0.06em",
    textTransform: "uppercase",
  },
  sidebarNav: {
    padding: "16px 12px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    flex: 1,
  },
  navItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "10px 12px",
    borderRadius: "8px",
    background: "transparent",
    border: "none",
    color: "#64748B",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
    textAlign: "left",
    width: "100%",
  },
  navItemActive: {
    background: "rgba(245,158,11,0.12)",
    color: "#F59E0B",
    fontWeight: 600,
  },
  navIcon: { fontSize: "15px", width: "20px", textAlign: "center" },
  navBadge: {
    padding: "2px 8px",
    borderRadius: "9999px",
    background: "rgba(245,158,11,0.15)",
    color: "#F59E0B",
    fontSize: "11px",
    fontWeight: 700,
  },
  sidebarFooter: {
    padding: "16px 12px 20px",
    borderTop: "1px solid #1E293B",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  totalPill: {
    background: "#1E293B",
    borderRadius: "10px",
    padding: "12px 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoutBtn: {
    padding: "9px",
    background: "transparent",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#64748B",
    fontSize: "13px",
    cursor: "pointer",
    width: "100%",
  },

  // Main
  main: {
    flex: 1,
    padding: "36px 44px",
    overflowY: "auto",
    maxWidth: "860px",
  },
  pageHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "28px",
  },
  pageTitle: {
    fontSize: "24px",
    fontWeight: 700,
    margin: "0 0 4px",
    color: "#F1F5F9",
    letterSpacing: "-0.4px",
  },
  pageDesc: { fontSize: "13px", color: "#64748B", margin: 0 },
  refreshBtn: {
    padding: "8px 16px",
    background: "transparent",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#94A3B8",
    fontSize: "13px",
    cursor: "pointer",
  },

  // Zone tabs
  zoneTabs: {
    display: "flex",
    gap: "8px",
    marginBottom: "24px",
    flexWrap: "wrap",
  },
  zoneTab: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 16px",
    borderRadius: "8px",
    background: "#1E293B",
    border: "1px solid #334155",
    color: "#94A3B8",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
  },
  zoneTabActive: {
    background: "rgba(245,158,11,0.12)",
    border: "1px solid rgba(245,158,11,0.4)",
    color: "#F59E0B",
    fontWeight: 600,
  },
  zoneCount: {
    padding: "1px 7px",
    borderRadius: "9999px",
    background: "rgba(255,255,255,0.06)",
    fontSize: "11px",
    fontWeight: 700,
  },

  // State boxes
  stateBox: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "80px 40px",
    background: "#1E293B",
    borderRadius: "14px",
    border: "1px solid #334155",
    textAlign: "center",
  },
  spinner: {
    width: "36px",
    height: "36px",
    border: "3px solid #334155",
    borderTop: "3px solid #F59E0B",
    borderRadius: "50%",
  },
  retryBtn: {
    marginTop: "16px",
    padding: "8px 20px",
    background: "rgba(245,158,11,0.15)",
    border: "1px solid rgba(245,158,11,0.3)",
    borderRadius: "8px",
    color: "#F59E0B",
    fontSize: "13px",
    cursor: "pointer",
  },

  // Cards
  cardList: { display: "flex", flexDirection: "column", gap: "14px" },
  card: {
    background: "#1E293B",
    border: "1px solid #334155",
    borderRadius: "12px",
    padding: "20px 22px",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    marginBottom: "12px",
  },
  cardName: { color: "#F1F5F9", fontWeight: 600, fontSize: "15px" },
  cardLocation: { color: "#64748B", fontSize: "12px" },
  cardDate: {
    display: "block",
    color: "#475569",
    fontSize: "11px",
    marginTop: "4px",
    textAlign: "right",
  },
  cardText: {
    color: "#CBD5E1",
    fontSize: "14px",
    lineHeight: 1.7,
    margin: "0 0 16px",
    fontStyle: "italic",
  },
  cardActions: { display: "flex", gap: "10px" },
  approveBtn: {
    padding: "8px 20px",
    background: "rgba(16,185,129,0.15)",
    border: "1px solid rgba(52,211,153,0.35)",
    borderRadius: "8px",
    color: "#34D399",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },
  rejectBtn: {
    padding: "8px 20px",
    background: "rgba(244,63,94,0.1)",
    border: "1px solid rgba(251,113,133,0.3)",
    borderRadius: "8px",
    color: "#FB7185",
    fontSize: "13px",
    fontWeight: 600,
    cursor: "pointer",
  },

  // Pagination
  pagination: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "16px",
    marginTop: "28px",
  },
  pageBtn: {
    padding: "8px 20px",
    background: "#1E293B",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#94A3B8",
    fontSize: "13px",
    fontWeight: 500,
    cursor: "pointer",
  },
  pageInfo: { color: "#64748B", fontSize: "13px" },

  // Toast
  toast: {
    position: "fixed",
    top: "20px",
    right: "24px",
    zIndex: 9999,
    padding: "12px 20px",
    borderRadius: "10px",
    border: "1px solid",
    fontSize: "13px",
    fontWeight: 600,
    boxShadow: "0 10px 40px rgba(0,0,0,0.4)",
  },
};
