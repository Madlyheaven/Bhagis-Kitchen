"use client";

import { useEffect, useState, useCallback } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface FoodOrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variantLabel?: string;
}

interface FoodOrder {
  id: number;
  publicOrderId: number;
  customerName: string;
  customerPhone: string;
  slotDate: string; // "YYYY-MM-DD"
  slotMeal: string; // "lunch" | "dinner"
  deliveryMode: string; // "pickup" | "rapido"
  deliveryLat?: number | null;
  deliveryLon?: number | null;
  deliveryFee: number;
  subtotal: number;
  discount: number;
  couponCode?: string | null;
  earnedCouponCode?: string | null;
  total: number;
  paymentOption: string; // "food_only" | "full"
  paymentStatus: string;
  fulfillmentStatus: string; // "upcoming" | "done" | "cancelled"
  createdAt: number;
  items: FoodOrderItem[];
}

type TabKey = "all" | "upcoming" | "done" | "cancelled";

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAGE_SIZE = 20;
const TAB_META: { key: TabKey; label: string; icon: string }[] = [
  { key: "all", label: "All Orders", icon: "🍜" },
  { key: "upcoming", label: "Upcoming", icon: "🕐" },
  { key: "done", label: "Done", icon: "✅" },
  { key: "cancelled", label: "Cancelled", icon: "✕" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(epoch: number): string {
  if (!epoch) return "—";
  return new Date(epoch * 1000).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatSlot(date: string, meal: string): string {
  const [y, m, d] = date.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const label = `${d} ${months[parseInt(m) - 1]} ${y}`;
  const emoji = meal === "dinner" ? "🌙" : "☀️";
  return `${emoji} ${meal.charAt(0).toUpperCase() + meal.slice(1)} — ${label}`;
}

function isToday(slotDate: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return slotDate === today;
}

function isFuture(slotDate: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  return slotDate > today;
}

function getSlotCategory(order: FoodOrder): "today" | "upcoming" | "past" {
  if (
    order.fulfillmentStatus === "done" ||
    order.fulfillmentStatus === "cancelled"
  )
    return "past";
  if (isToday(order.slotDate)) return "today";
  if (isFuture(order.slotDate)) return "upcoming";
  return "past";
}

function statusColor(status: string): string {
  switch (status) {
    case "upcoming":
      return "#F59E0B";
    case "done":
      return "#34D399";
    case "cancelled":
      return "#FB7185";
    default:
      return "#94A3B8";
  }
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function AdminFoodOrdersPage() {
  const [token, setToken] = useState<string | null>(null);
  const [adminId, setAdminId] = useState("");
  const [adminPass, setAdminPass] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
  } | null>(null);

  // Restore token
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

  // ── Fetch orders ──
  const fetchOrders = useCallback(
    async (tok: string, tab: TabKey, pg: number) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({ page: String(pg) });
        if (tab !== "all") params.set("status", tab);
        const res = await fetch(`/api/admin/food-orders?${params}`, {
          headers: { Authorization: `Bearer ${tok}` },
        });
        const data = await res.json();
        if (!res.ok || !data.ok)
          throw new Error(data.error ?? "Failed to fetch.");
        setOrders(data.orders ?? []);
        setTotal(data.total ?? 0);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load orders.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (token) fetchOrders(token, activeTab, page);
  }, [token, activeTab, page, fetchOrders]);

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  // ── Toast ──
  function showToast(msg: string, type: "success" | "error") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  // ── Update status ──
  async function handleStatusChange(id: number, fulfillmentStatus: string) {
    if (!token) return;
    setActionLoading(id);
    try {
      const res = await fetch(`/api/admin/food-orders?id=${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fulfillmentStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Update failed.");
      const publicOrderId = orders.find((order) => order.id === id)?.publicOrderId ?? id;
      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, fulfillmentStatus } : o)),
      );
      showToast(`Order #BKF-${publicOrderId} marked as ${fulfillmentStatus}`, "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Something went wrong.", "error");
    } finally {
      setActionLoading(null);
    }
  }

  function handleLogout() {
    sessionStorage.removeItem("bhagi_admin_token");
    setToken(null);
    setOrders([]);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // ─── LOGIN SCREEN ────────────────────────────────────────────────────────────
  if (!token) {
    return (
      <div style={s.loginRoot}>
        <div style={s.loginCard}>
          <div style={s.loginLogo}>
            <span style={{ fontSize: "32px" }}>🍜</span>
          </div>
          <h1 style={s.loginTitle}>Bhagi&apos;s Kitchen</h1>
          <p style={s.loginSubtitle}>Food Orders — Admin</p>
          <form onSubmit={handleLogin} style={{ width: "100%" }}>
            <div style={s.fieldGroup}>
              <label style={s.label}>Admin ID</label>
              <input
                style={s.input}
                type="text"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="Enter admin ID"
                autoComplete="username"
                required
              />
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>Password</label>
              <input
                style={s.input}
                type="password"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
            {loginError && <p style={s.errorText}>{loginError}</p>}
            <button style={s.loginBtn} type="submit" disabled={loginLoading}>
              {loginLoading ? "Signing in…" : "Sign In →"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ─── DASHBOARD ───────────────────────────────────────────────────────────────
  // Compute tab counts from current loaded data (client-side split for "all" tab)
  const todayOrders = orders.filter(
    (o) => isToday(o.slotDate) && o.fulfillmentStatus === "upcoming",
  );
  const upcomingOrders = orders.filter(
    (o) => isFuture(o.slotDate) && o.fulfillmentStatus === "upcoming",
  );

  return (
    <div style={s.dashRoot}>
      {/* Toast */}
      {toast && (
        <div
          style={{
            ...s.toast,
            background: toast.type === "success" ? "#064e3b" : "#4c0519",
            borderColor: toast.type === "success" ? "#34D399" : "#FB7185",
            color: toast.type === "success" ? "#34D399" : "#FB7185",
          }}
        >
          {toast.msg}
        </div>
      )}

      {/* ── Sidebar ── */}
      <aside style={s.sidebar}>
        <div style={s.sidebarBrand}>
          <span style={{ fontSize: "26px" }}>🍜</span>
          <div>
            <div style={s.brandName}>Pulavs &amp; Curries</div>
            <div style={s.brandSub}>Order Management</div>
          </div>
        </div>

        <nav style={s.sidebarNav}>
          {TAB_META.map(({ key, label, icon }) => (
            <button
              key={key}
              style={{
                ...s.navItem,
                ...(activeTab === key ? s.navItemActive : {}),
              }}
              onClick={() => setActiveTab(key)}
            >
              <span style={s.navIcon}>{icon}</span>
              <span style={{ flex: 1 }}>{label}</span>
            </button>
          ))}

          {/* Today highlight */}
          {activeTab === "all" && todayOrders.length > 0 && (
            <div style={s.todayBanner}>
              <span style={{ fontSize: "18px" }}>☀️</span>
              <div>
                <div
                  style={{
                    color: "#FCD34D",
                    fontWeight: 700,
                    fontSize: "13px",
                  }}
                >
                  {todayOrders.length} order
                  {todayOrders.length !== 1 ? "s" : ""} TODAY
                </div>
                <div style={{ color: "#92400E", fontSize: "11px" }}>
                  Need preparation
                </div>
              </div>
            </div>
          )}
        </nav>

        <div style={s.sidebarFooter}>
          <div style={s.totalPill}>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>
              Total (this view)
            </span>
            <span
              style={{ color: "#F1F5F9", fontWeight: 700, fontSize: "20px" }}
            >
              {total}
            </span>
          </div>
          <button style={s.logoutBtn} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={s.main}>
        {/* Page header */}
        <div style={s.pageHeader}>
          <div>
            <h1 style={s.pageTitle}>🍜 Pulavs &amp; Curries — Orders</h1>
            <p style={s.pageDesc}>
              Track and manage food slot orders. Mark today&apos;s orders done
              after delivery.
            </p>
          </div>
          <button
            style={s.refreshBtn}
            onClick={() => token && fetchOrders(token, activeTab, page)}
          >
            ↺ Refresh
          </button>
        </div>

        {/* Stats strip */}
        {activeTab === "all" && !loading && orders.length > 0 && (
          <div style={s.statsStrip}>
            <div style={s.statBox}>
              <span style={{ fontSize: "20px" }}>☀️</span>
              <div>
                <div style={{ color: "#FCD34D", fontWeight: 700 }}>
                  {todayOrders.length}
                </div>
                <div style={{ color: "#92400E", fontSize: "11px" }}>Today</div>
              </div>
            </div>
            <div style={s.statBox}>
              <span style={{ fontSize: "20px" }}>🕐</span>
              <div>
                <div style={{ color: "#93C5FD", fontWeight: 700 }}>
                  {upcomingOrders.length}
                </div>
                <div style={{ color: "#1E3A5F", fontSize: "11px" }}>
                  Upcoming
                </div>
              </div>
            </div>
            <div style={s.statBox}>
              <span style={{ fontSize: "20px" }}>✅</span>
              <div>
                <div style={{ color: "#34D399", fontWeight: 700 }}>
                  {orders.filter((o) => o.fulfillmentStatus === "done").length}
                </div>
                <div style={{ color: "#064e3b", fontSize: "11px" }}>Done</div>
              </div>
            </div>
          </div>
        )}

        {/* Body */}
        {loading ? (
          <div style={s.stateBox}>
            <div style={s.spinner} />
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>
              Loading orders…
            </p>
          </div>
        ) : error ? (
          <div style={s.stateBox}>
            <p style={{ color: "#FB7185" }}>⚠ {error}</p>
            <button
              style={s.retryBtn}
              onClick={() => token && fetchOrders(token, activeTab, page)}
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div style={s.stateBox}>
            <span style={{ fontSize: "48px" }}>🎉</span>
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>
              No {activeTab !== "all" ? activeTab : ""} orders found.
            </p>
          </div>
        ) : (
          <>
            <div style={s.cardList}>
              {orders.map((order) => (
                <FoodOrderCard
                  key={order.id}
                  order={order}
                  busy={actionLoading === order.id}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div style={s.pagination}>
                <button
                  style={{ ...s.pageBtn, opacity: page <= 1 ? 0.4 : 1 }}
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span style={s.pageInfo}>
                  Page {page} of {totalPages}
                </span>
                <button
                  style={{
                    ...s.pageBtn,
                    opacity: page >= totalPages ? 0.4 : 1,
                  }}
                  disabled={page >= totalPages}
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

// ─── Order Card ───────────────────────────────────────────────────────────────
function FoodOrderCard({
  order,
  busy,
  onStatusChange,
}: {
  order: FoodOrder;
  busy: boolean;
  onStatusChange: (id: number, status: string) => void;
}) {
  const slotCat = getSlotCategory(order);
  const borderColor =
    slotCat === "today"
      ? "#F59E0B"
      : order.fulfillmentStatus === "done"
        ? "#34D399"
        : order.fulfillmentStatus === "cancelled"
          ? "#FB7185"
          : "#334155";

  const mapsUrl =
    order.deliveryMode === "rapido" && order.deliveryLat && order.deliveryLon
      ? `https://www.google.com/maps?q=${order.deliveryLat},${order.deliveryLon}`
      : null;

  return (
    <div style={{ ...s.card, borderColor }}>
      {/* Card header */}
      <div style={s.cardHeader}>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <code style={s.orderId}>#BKF-{order.publicOrderId}</code>
            {slotCat === "today" && (
              <span
                style={{
                  ...s.badge,
                  background: "rgba(245,158,11,0.2)",
                  color: "#FCD34D",
                  borderColor: "rgba(245,158,11,0.4)",
                }}
              >
                ☀️ TODAY
              </span>
            )}
            <span
              style={{
                ...s.badge,
                background: `${statusColor(order.fulfillmentStatus)}22`,
                color: statusColor(order.fulfillmentStatus),
                borderColor: `${statusColor(order.fulfillmentStatus)}44`,
              }}
            >
              {order.fulfillmentStatus.toUpperCase()}
            </span>
          </div>
          <div style={{ color: "#F1F5F9", fontWeight: 600, fontSize: "15px" }}>
            {order.customerName}
          </div>
          <div style={{ color: "#64748B", fontSize: "12px" }}>
            📱 +91 {order.customerPhone}
          </div>
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={s.slotLabel}>
            {formatSlot(order.slotDate, order.slotMeal)}
          </div>
          <div style={s.cardDate}>{formatDate(order.createdAt)}</div>
        </div>
      </div>

      {/* Delivery */}
      <div style={s.deliveryRow}>
        {order.deliveryMode === "pickup" ? (
          <span style={s.deliveryBadge}>🏠 Self Pickup</span>
        ) : (
          <span
            style={{
              ...s.deliveryBadge,
              background: "rgba(147,197,253,0.1)",
              color: "#93C5FD",
              borderColor: "rgba(147,197,253,0.3)",
            }}
          >
            🛵 Rapido Delivery
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                style={{
                  marginLeft: "8px",
                  color: "#60A5FA",
                  fontSize: "11px",
                }}
              >
                📍 Map
              </a>
            )}
          </span>
        )}
        {order.paymentOption === "food_only" && (
          <span
            style={{
              ...s.deliveryBadge,
              background: "rgba(251,113,133,0.1)",
              color: "#FB7185",
              borderColor: "rgba(251,113,133,0.3)",
            }}
          >
            ⚠️ Delivery fee due on arrival: Rs.{Math.round(order.deliveryFee)}
          </span>
        )}
      </div>

      {/* Items */}
      <div style={s.itemsSection}>
        {order.items.map((item, i) => (
          <div key={i} style={s.itemRow}>
            <span style={{ color: "#94A3B8", marginRight: "6px" }}>•</span>
            <span style={{ color: "#CBD5E1", flex: 1 }}>
              {item.name}
              {item.variantLabel ? ` (${item.variantLabel})` : ""} ×
              {item.quantity}
            </span>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>
              Rs.{Math.round(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      {/* Financials */}
      <div style={s.financials}>
        <span style={{ color: "#64748B", fontSize: "12px" }}>
          Subtotal: Rs.{Math.round(order.subtotal)}
          {order.deliveryFee > 0
            ? ` + Rs.${Math.round(order.deliveryFee)} delivery`
            : ""}
          {order.discount > 0
            ? ` - Rs.${Math.round(order.discount)} (${order.couponCode ?? "coupon"})`
            : ""}
        </span>
        <span style={{ color: "#F59E0B", fontWeight: 700, fontSize: "14px" }}>
          Total Paid: Rs.{Math.round(order.total)}
        </span>
      </div>
      {order.earnedCouponCode ? (
        <div style={{ marginTop: "8px", color: "#FBBF24", fontSize: "11px", fontWeight: 700 }}>
          {order.fulfillmentStatus === "done"
            ? "Activated reward"
            : order.fulfillmentStatus === "cancelled"
              ? "Revoked reward"
              : "Pending next-order reward"}: {order.earnedCouponCode}
        </div>
      ) : null}

      {/* Status changer */}
      <div style={s.statusRow}>
        <span style={{ color: "#64748B", fontSize: "12px" }}>
          Update status:
        </span>
        <select
          value={order.fulfillmentStatus}
          disabled={busy}
          onChange={(e) => onStatusChange(order.id, e.target.value)}
          style={{
            ...s.statusSelect,
            borderColor: statusColor(order.fulfillmentStatus),
            opacity: busy ? 0.5 : 1,
          }}
        >
          <option value="upcoming">🕐 Upcoming</option>
          <option value="done">✅ Done</option>
          <option value="cancelled">✕ Cancelled</option>
        </select>
        {busy && (
          <span style={{ color: "#94A3B8", fontSize: "12px" }}>Saving…</span>
        )}
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s: Record<string, React.CSSProperties> = {
  // Login
  loginRoot: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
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
  },

  // Dashboard
  dashRoot: {
    display: "flex",
    flex: 1,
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
    height: "calc(100vh - 56px)",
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
  todayBanner: {
    marginTop: "8px",
    padding: "12px",
    borderRadius: "8px",
    background: "rgba(245,158,11,0.1)",
    border: "1px solid rgba(245,158,11,0.25)",
    display: "flex",
    alignItems: "center",
    gap: "10px",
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
  main: { flex: 1, padding: "36px 44px", overflowY: "auto", maxWidth: "900px" },
  pageHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: "20px",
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

  // Stats strip
  statsStrip: {
    display: "flex",
    gap: "12px",
    marginBottom: "24px",
    flexWrap: "wrap",
  },
  statBox: {
    background: "#1E293B",
    border: "1px solid #334155",
    borderRadius: "10px",
    padding: "14px 18px",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    minWidth: "110px",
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
    animation: "spin 0.8s linear infinite",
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
    border: "2px solid #334155",
    borderRadius: "12px",
    padding: "20px 22px",
  },
  cardHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    marginBottom: "14px",
  },
  orderId: {
    background: "rgba(245,158,11,0.15)",
    color: "#F59E0B",
    border: "1px solid rgba(245,158,11,0.3)",
    borderRadius: "6px",
    padding: "2px 8px",
    fontSize: "12px",
    fontWeight: 700,
    fontFamily: "monospace",
  },
  badge: {
    display: "inline-flex",
    alignItems: "center",
    padding: "2px 8px",
    borderRadius: "9999px",
    fontSize: "10px",
    fontWeight: 700,
    border: "1px solid",
    letterSpacing: "0.04em",
  },
  slotLabel: {
    color: "#F1F5F9",
    fontWeight: 600,
    fontSize: "14px",
    marginBottom: "4px",
  },
  cardDate: { color: "#475569", fontSize: "11px" },
  deliveryRow: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
    marginBottom: "12px",
  },
  deliveryBadge: {
    display: "inline-flex",
    alignItems: "center",
    padding: "4px 10px",
    borderRadius: "6px",
    background: "rgba(16,185,129,0.1)",
    color: "#34D399",
    border: "1px solid rgba(52,211,153,0.3)",
    fontSize: "12px",
    fontWeight: 500,
  },
  itemsSection: {
    background: "#0F172A",
    borderRadius: "8px",
    padding: "12px",
    marginBottom: "12px",
  },
  itemRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: "4px",
    padding: "3px 0",
    fontSize: "13px",
  },
  financials: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "10px 0",
    borderTop: "1px solid #1E293B",
    marginBottom: "12px",
  },
  statusRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    borderTop: "1px solid #1E293B",
    paddingTop: "12px",
  },
  statusSelect: {
    padding: "6px 10px",
    background: "#0F172A",
    border: "1px solid",
    borderRadius: "6px",
    color: "#F1F5F9",
    fontSize: "12px",
    fontWeight: 500,
    cursor: "pointer",
    outline: "none",
  },

  // Pagination
  pagination: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "16px",
    marginTop: "24px",
  },
  pageBtn: {
    padding: "8px 18px",
    background: "#1E293B",
    border: "1px solid #334155",
    borderRadius: "8px",
    color: "#94A3B8",
    fontSize: "13px",
    cursor: "pointer",
  },
  pageInfo: { color: "#64748B", fontSize: "13px" },

  // Toast
  toast: {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    padding: "12px 20px",
    borderRadius: "10px",
    border: "1px solid",
    fontSize: "13px",
    fontWeight: 600,
    zIndex: 9999,
    boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
  },
};
