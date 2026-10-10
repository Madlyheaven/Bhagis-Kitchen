"use client";

import { useEffect, useState, useCallback } from "react";
import { adminFetch } from "@/lib/admin-client";
import { AdminMetricButton } from "@/components/admin/AdminMetricButton";
import workspace from "@/components/admin/admin-workspace.module.css";

// ─── Types ─────────────────────────────────────────────────────────────────────
interface OrderItem {
  name: string;
  quantity: number;
  unitPrice: number;
}

interface Order {
  id: number;
  publicOrderId: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shipping: string;
  subtotal: number;
  shippingFee: number;
  couponCode?: string;
  couponDiscount: number;
  total: number;
  paymentStatus: string;
  fulfillmentStatus: string; // "upcoming" | "dispatched" | "done" | "cancelled"
  notes?: string;
  createdAt: number;
  items: OrderItem[];
}

type TabKey = "all" | "upcoming" | "dispatched" | "done" | "cancelled";

// ─── Constants ─────────────────────────────────────────────────────────────────
const PAGE_SIZE = 20;
const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "all",        label: "All Orders",  icon: "📦" },
  { key: "upcoming",   label: "Upcoming",    icon: "🕐" },
  { key: "dispatched", label: "Dispatched",  icon: "🚚" },
  { key: "done",       label: "Done",        icon: "✅" },
  { key: "cancelled",  label: "Cancelled",   icon: "✕"  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(epoch: number): string {
  if (!epoch) return "—";
  return new Date(epoch * 1000).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function statusColor(status: string): string {
  switch (status) {
    case "upcoming":   return "#F59E0B";
    case "dispatched": return "#60A5FA";
    case "done":       return "#34D399";
    case "cancelled":  return "#FB7185";
    default:           return "#94A3B8";
  }
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({ upcoming: 0, dispatched: 0, done: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState<TabKey>("all");
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const fetchOrders = useCallback(async (tab: TabKey, pg: number) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(pg) });
      if (tab !== "all") params.set("status", tab);
      const res = await adminFetch(`/api/admin/orders?${params}`);
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Failed to fetch.");
      setOrders(data.orders ?? []);
      setTotal(data.total ?? 0);
      setSummary(data.summary ?? { upcoming: 0, dispatched: 0, done: 0 });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load orders.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchOrders(activeTab, page); }, [activeTab, page, fetchOrders]);
  useEffect(() => { setPage(1); }, [activeTab]);

  function showToast(msg: string, type: "success" | "error") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleStatusChange(id: number, fulfillmentStatus: string) {
    setActionLoading(id);
    try {
      const res = await adminFetch(`/api/admin/orders?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fulfillmentStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Update failed.");
      const publicOrderId = orders.find((order) => order.id === id)?.publicOrderId ?? id;
      await fetchOrders(activeTab, page);
      showToast(`Order #BK-${publicOrderId} marked as ${fulfillmentStatus}`, "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Something went wrong.", "error");
    } finally { setActionLoading(null); }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className={workspace.workspace} style={s.dashRoot}>
      {toast && (
        <div style={{
          ...s.toast,
          background: toast.type === "success" ? "#064e3b" : "#4c0519",
          borderColor: toast.type === "success" ? "#34D399" : "#FB7185",
          color: toast.type === "success" ? "#34D399" : "#FB7185",
        }}>{toast.msg}</div>
      )}

      <aside className={workspace.sidebar} style={s.sidebar}>
        <div className={workspace.sidebarBrand} style={s.sidebarBrand}>
          <span style={{ fontSize: "26px" }}>📦</span>
          <div>
            <div style={s.brandName}>Shelf Collection</div>
            <div style={s.brandSub}>Order Management</div>
          </div>
        </div>
        <nav className={workspace.sidebarNav} style={s.sidebarNav}>
          {TABS.map(({ key, label, icon }) => (
            <button
              key={key}
              className={workspace.navButton}
              style={{ ...s.navItem, ...(activeTab === key ? s.navItemActive : {}) }}
              onClick={() => setActiveTab(key)}
            >
              <span style={s.navIcon}>{icon}</span>
              <span style={{ flex: 1 }}>{label}</span>
            </button>
          ))}
        </nav>
        <div className={workspace.sidebarFooter} style={s.sidebarFooter}>
          <div style={s.totalPill}>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>Total (this view)</span>
            <span style={{ color: "#F1F5F9", fontWeight: 700, fontSize: "20px" }}>{total}</span>
          </div>
        </div>
      </aside>

      <main className={workspace.main} style={s.main}>
        <div className={workspace.pageHeader} style={s.pageHeader}>
          <div>
            <p style={s.pageEyebrow}>Shelf fulfilment</p>
            <h1 style={s.pageTitle}>Shelf Collection orders</h1>
            <p style={s.pageDesc}>
              Manage fulfillment for pickle, snack &amp; health product orders.
              Orders older than 3 months are automatically archived.
            </p>
          </div>
          <button className={workspace.refreshButton} style={s.refreshBtn} onClick={() => fetchOrders(activeTab, page)}>
            ↺ Refresh
          </button>
        </div>

        {!loading && (
          <div style={s.statsStrip}>
            <AdminMetricButton
              icon="◷"
              value={summary.upcoming}
              label="Ready to pack"
              hint="Open upcoming orders"
              tone="amber"
              active={activeTab === "upcoming"}
              onClick={() => setActiveTab("upcoming")}
            />
            <AdminMetricButton
              icon="→"
              value={summary.dispatched}
              label="On the way"
              hint="Open dispatched orders"
              tone="sky"
              active={activeTab === "dispatched"}
              onClick={() => setActiveTab("dispatched")}
            />
            <AdminMetricButton
              icon="✓"
              value={summary.done}
              label="Completed"
              hint="View delivered orders"
              tone="emerald"
              active={activeTab === "done"}
              onClick={() => setActiveTab("done")}
            />
          </div>
        )}

        {loading ? (
          <div style={s.stateBox}>
            <div style={s.spinner} />
            <p style={{ color: "#94A3B8", marginTop: "12px" }}>Loading orders…</p>
          </div>
        ) : error ? (
          <div style={s.stateBox}>
            <p style={{ color: "#FB7185" }}>⚠ {error}</p>
            <button style={s.retryBtn} onClick={() => fetchOrders(activeTab, page)}>Retry</button>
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
                <ShelfOrderCard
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
                >← Prev</button>
                <span style={s.pageInfo}>Page {page} of {totalPages}</span>
                <button
                  style={{ ...s.pageBtn, opacity: page >= totalPages ? 0.4 : 1 }}
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >Next →</button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function ShelfOrderCard({
  order, busy, onStatusChange,
}: {
  order: Order;
  busy: boolean;
  onStatusChange: (id: number, status: string) => void;
}) {
  return (
    <div className={workspace.panelCard} style={{ ...s.card, borderColor: statusColor(order.fulfillmentStatus) }}>
      <div className={workspace.cardHeader} style={s.cardHeader}>
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <code style={s.orderId}>#BK-{order.publicOrderId}</code>
            <span style={{
              ...s.badge,
              background: `${statusColor(order.fulfillmentStatus)}22`,
              color: statusColor(order.fulfillmentStatus),
              borderColor: `${statusColor(order.fulfillmentStatus)}44`,
            }}>
              {order.fulfillmentStatus.toUpperCase()}
            </span>
          </div>
          <div style={{ color: "#F1F5F9", fontWeight: 600, fontSize: "15px" }}>{order.customerName}</div>
          <div style={{ color: "#64748B", fontSize: "12px" }}>📱 +91 {order.customerPhone}</div>
          {order.customerEmail && (
            <div style={{ color: "#64748B", fontSize: "12px" }}>✉ {order.customerEmail}</div>
          )}
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={s.cardDate}>{formatDate(order.createdAt)}</div>
          <div style={{ color: "#F59E0B", fontWeight: 700, fontSize: "16px", marginTop: "6px" }}>
            Rs.{Math.round(order.total)}
          </div>
        </div>
      </div>

      <div style={s.shippingRow}>
        <span style={{ color: "#94A3B8", fontSize: "11px" }}>📍</span>
        <span style={{ color: "#CBD5E1", fontSize: "12px" }}>{order.shipping}</span>
      </div>

      <div style={s.itemsSection}>
        {order.items.map((item, i) => (
          <div key={i} style={s.itemRow}>
            <span style={{ color: "#94A3B8", marginRight: "6px" }}>•</span>
            <span style={{ color: "#CBD5E1", flex: 1 }}>{item.name} x{item.quantity}</span>
            <span style={{ color: "#94A3B8", fontSize: "12px" }}>
              Rs.{Math.round(item.unitPrice * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className={workspace.financials} style={s.financials}>
        <span style={{ color: "#64748B", fontSize: "12px" }}>
          Subtotal: Rs.{Math.round(order.subtotal)}
          {order.shippingFee > 0 ? ` + Rs.${Math.round(order.shippingFee)} shipping` : " (free shipping)"}
          {order.couponDiscount > 0 ? ` - Rs.${Math.round(order.couponDiscount)} (${order.couponCode})` : ""}
        </span>
        <span style={{ color: "#F59E0B", fontWeight: 700, fontSize: "14px" }}>
          Total: Rs.{Math.round(order.total)}
        </span>
      </div>

      <div style={s.statusRow}>
        <span style={{ color: "#64748B", fontSize: "12px" }}>Update status:</span>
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
          <option value="dispatched">🚚 Dispatched</option>
          <option value="done">✅ Done</option>
          <option value="cancelled">✕ Cancelled</option>
        </select>
        {busy && <span style={{ color: "#94A3B8", fontSize: "12px" }}>Saving…</span>}
      </div>
    </div>
  );
}

const s: Record<string, React.CSSProperties> = {
  loginRoot: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" },
  loginCard: { background: "#1E293B", border: "1px solid #334155", borderRadius: "16px", padding: "40px 36px", width: "100%", maxWidth: "400px", display: "flex", flexDirection: "column", alignItems: "center", gap: "8px", boxShadow: "0 25px 50px rgba(0,0,0,0.5)" },
  loginLogo: { width: "64px", height: "64px", borderRadius: "16px", background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.3)", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "8px" },
  loginTitle: { color: "#F1F5F9", fontSize: "22px", fontWeight: 700, margin: 0 },
  loginSubtitle: { color: "#64748B", fontSize: "12px", margin: "0 0 24px", letterSpacing: "0.05em", textTransform: "uppercase" },
  fieldGroup: { width: "100%", marginBottom: "16px" },
  label: { display: "block", color: "#94A3B8", fontSize: "11px", fontWeight: 600, marginBottom: "6px", letterSpacing: "0.05em", textTransform: "uppercase" },
  input: { width: "100%", padding: "10px 14px", background: "#0F172A", border: "1px solid #334155", borderRadius: "8px", color: "#F1F5F9", fontSize: "14px", outline: "none", boxSizing: "border-box" },
  errorText: { color: "#FB7185", fontSize: "13px", margin: "0 0 12px", textAlign: "center" },
  loginBtn: { width: "100%", padding: "12px", background: "linear-gradient(135deg, #F59E0B, #D97706)", border: "none", borderRadius: "8px", color: "#0F172A", fontWeight: 700, fontSize: "14px", cursor: "pointer", marginTop: "4px" },
  dashRoot: { display: "flex", flex: 1, minHeight: "calc(100vh - 74px)", fontFamily: "Inter, system-ui, sans-serif", color: "#F1F5F9" },
  sidebar: { width: "252px", flexShrink: 0, background: "linear-gradient(180deg, rgba(8,24,28,.96), rgba(8,13,24,.94))", borderRight: "1px solid rgba(255,255,255,.07)", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "calc(100vh - 74px)", overflowY: "auto" },
  sidebarBrand: { display: "flex", alignItems: "center", gap: "12px", padding: "30px 22px 22px", borderBottom: "1px solid rgba(255,255,255,.07)" },
  brandName: { color: "#F1F5F9", fontWeight: 700, fontSize: "14px", lineHeight: 1.2 },
  brandSub: { color: "#64748B", fontSize: "10px", letterSpacing: "0.06em", textTransform: "uppercase" },
  sidebarNav: { padding: "18px 14px", display: "flex", flexDirection: "column", gap: "7px", flex: 1 },
  navItem: { display: "flex", alignItems: "center", gap: "10px", padding: "11px 13px", borderRadius: "12px", background: "transparent", border: "1px solid transparent", color: "#8291a8", fontSize: "14px", fontWeight: 500, cursor: "pointer", textAlign: "left", width: "100%" },
  navItemActive: { background: "linear-gradient(100deg, rgba(16,185,129,.18), rgba(20,184,166,.07))", color: "#6EE7B7", fontWeight: 600, border: "1px solid rgba(52,211,153,.18)", boxShadow: "inset 3px 0 #34d399" },
  navIcon: { fontSize: "15px", width: "20px", textAlign: "center" },
  sidebarFooter: { padding: "16px 14px 20px", borderTop: "1px solid rgba(255,255,255,.07)", display: "flex", flexDirection: "column", gap: "12px" },
  totalPill: { background: "linear-gradient(135deg, rgba(16,185,129,.1), rgba(30,41,59,.6))", border: "1px solid rgba(255,255,255,.07)", borderRadius: "14px", padding: "13px 16px", display: "flex", alignItems: "center", justifyContent: "space-between" },
  logoutBtn: { padding: "9px", background: "transparent", border: "1px solid #334155", borderRadius: "8px", color: "#64748B", fontSize: "13px", cursor: "pointer", width: "100%" },
  main: { flex: 1, width: "100%", padding: "44px 48px 64px", overflowY: "auto", maxWidth: "1160px" },
  pageHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "26px" },
  pageEyebrow: { margin: "0 0 8px", color: "#6EE7B7", fontSize: "10px", fontWeight: 800, letterSpacing: ".2em", textTransform: "uppercase" },
  pageTitle: { fontSize: "30px", fontWeight: 800, margin: "0 0 8px", color: "#F1F5F9", letterSpacing: "-0.7px" },
  pageDesc: { fontSize: "13px", color: "#8291a8", margin: 0, maxWidth: "540px", lineHeight: 1.7 },
  refreshBtn: { padding: "10px 16px", background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.1)", borderRadius: "12px", color: "#CBD5E1", fontSize: "13px", cursor: "pointer" },
  statsStrip: { display: "flex", gap: "14px", marginBottom: "28px", flexWrap: "wrap" },
  stateBox: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 40px", background: "linear-gradient(145deg, rgba(30,41,59,.82), rgba(15,23,42,.82))", borderRadius: "20px", border: "1px solid rgba(255,255,255,.08)", textAlign: "center", boxShadow: "inset 0 1px rgba(255,255,255,.05)" },
  spinner: { width: "36px", height: "36px", border: "3px solid #334155", borderTop: "3px solid #F59E0B", borderRadius: "50%" },
  retryBtn: { marginTop: "16px", padding: "8px 20px", background: "rgba(245,158,11,0.15)", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "8px", color: "#F59E0B", fontSize: "13px", cursor: "pointer" },
  cardList: { display: "flex", flexDirection: "column", gap: "18px" },
  card: { background: "linear-gradient(145deg, rgba(30,41,59,.9), rgba(15,23,42,.86))", border: "1px solid", borderRadius: "20px", padding: "23px 25px", boxShadow: "0 16px 40px rgba(0,0,0,.2), inset 0 1px rgba(255,255,255,.055)" },
  cardHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "12px" },
  orderId: { background: "rgba(245,158,11,0.15)", color: "#F59E0B", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "6px", padding: "2px 8px", fontSize: "12px", fontWeight: 700, fontFamily: "monospace" },
  badge: { display: "inline-flex", alignItems: "center", padding: "2px 8px", borderRadius: "9999px", fontSize: "10px", fontWeight: 700, border: "1px solid", letterSpacing: "0.04em" },
  cardDate: { color: "#475569", fontSize: "11px" },
  shippingRow: { display: "flex", gap: "7px", alignItems: "flex-start", marginBottom: "12px", padding: "10px 12px", background: "rgba(3,7,18,.46)", border: "1px solid rgba(255,255,255,.045)", borderRadius: "11px" },
  itemsSection: { background: "rgba(3,7,18,.48)", border: "1px solid rgba(255,255,255,.045)", borderRadius: "13px", padding: "14px", marginBottom: "12px" },
  itemRow: { display: "flex", alignItems: "flex-start", gap: "4px", padding: "3px 0", fontSize: "13px" },
  financials: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderTop: "1px solid rgba(255,255,255,.07)", marginBottom: "12px" },
  statusRow: { display: "flex", alignItems: "center", gap: "10px", borderTop: "1px solid rgba(255,255,255,.07)", paddingTop: "14px" },
  statusSelect: { padding: "6px 10px", background: "#0F172A", border: "1px solid", borderRadius: "6px", color: "#F1F5F9", fontSize: "12px", fontWeight: 500, cursor: "pointer", outline: "none" },
  pagination: { display: "flex", justifyContent: "center", alignItems: "center", gap: "16px", marginTop: "24px" },
  pageBtn: { padding: "8px 18px", background: "#1E293B", border: "1px solid #334155", borderRadius: "8px", color: "#94A3B8", fontSize: "13px", cursor: "pointer" },
  pageInfo: { color: "#64748B", fontSize: "13px" },
  toast: { position: "fixed", bottom: "24px", right: "24px", padding: "12px 20px", borderRadius: "10px", border: "1px solid", fontSize: "13px", fontWeight: 600, zIndex: 9999, boxShadow: "0 8px 24px rgba(0,0,0,0.5)" },
};
